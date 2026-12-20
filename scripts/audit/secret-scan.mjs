#!/usr/bin/env node
/**
 * secret-scan — no secret in the repo, no .env tracked, no suspicious literals
 * in code (CLAUDE.md §4). Mechanical: catches what it greps for, nothing more.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
let failures = [];

const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
if (tracked.includes('.env')) failures.push('.env is tracked by git');

const CODE_DIRS = ['src/', 'scripts/', 'tools/', 'db/', 'config/'];
const SUSPICIOUS = [
  /(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*['"][A-Za-z0-9+/_-]{12,}['"]/i,
  /FIELD_KEYS\s*[:=]\s*['"]?\d{1,3}:[0-9a-f]{64}/i, // the MCS2 key ring: its name ends in neither "key" nor "secret"
  /-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----/,
  /postgres:\/\/[^'"\s]*:[^'"\s]*@(?!localhost|127\.0\.0\.1)/ // credentials to a non-local host (loopback is local)
];
const ALLOW = [/change-me/, /0{64}/, /EXCLUDED\.pass_hash/, /pass_hash/, /code_hash/, /PASSWORD '\$\{/, /\$\{/ /* an interpolated template holds no literal credential */];

for (const f of tracked.filter((f) => CODE_DIRS.some((d) => f.startsWith(d)))) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const re of SUSPICIOUS) {
    const m = text.match(re);
    if (m && !ALLOW.some((a) => a.test(m[0]))) failures.push(`${f}: suspicious literal ${JSON.stringify(m[0].slice(0, 60))}`);
  }
}

// client code must never read a secret: no PUBLIC_-exposed secret names
for (const f of tracked.filter((f) => f.startsWith('src/') && !f.includes('lib/server'))) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  // G17 (kit 3): the environment now reaches the server through $lib/server/process-env (or kit 3's
  // $app/env/private); a raw process.env read in client code is refused the same way.
  if (/\$env\/(static|dynamic)\/private|\$app\/env\/private|\$lib\/server\/process-env|\bprocess\.env\b/.test(text) && !f.endsWith('.server.ts') && !f.includes('service-worker'))
    failures.push(`${f}: imports private env outside lib/server or *.server.ts`);
}

if (failures.length) {
  console.error('secret-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('secret-scan OK');
