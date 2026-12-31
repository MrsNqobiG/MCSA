#!/usr/bin/env node
/**
 * secret-scan — no secret in any tracked text file, no .env tracked (CLAUDE.md §4).
 * Mechanical: catches what it greps for, nothing more. It says where, and never prints what it found.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
let failures = [];

const tracked = execSync('git ls-files -z', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
// .env.example is the template, and is read like any other file
for (const f of tracked) if (/^\.env(\..+)?$/.test(path.posix.basename(f)) && path.posix.basename(f) !== '.env.example') failures.push(`${f}: an environment file is tracked by git`);

const NAMED = '(?:password|passwd|passphrase|secret|api[_-]?key|token|private[_-]?key)';
/** What a secret looks like. Every match in every tracked text file is judged, not the first of each file (L1008). */
const SUSPICIOUS = [
  ['a named secret', new RegExp(`${NAMED}['"]?\\s*[:=]\\s*(['"])(?<v>[\\w+/.=-]{12,})\\1`, 'gi')],
  ['a key ring', /FIELD_KEYS\s*[:=]\s*['"]?(?<v>\d{1,3}:[0-9a-f]{64})/gi], // the MCS2 key ring: its name ends in neither "key" nor "secret"
  ['a private key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/g],
  ['a database password', /postgres(?:ql)?:\/\/[^'"\s:/]*:(?<v>[^'"\s@]*)@(?!localhost|127\.0\.0\.1)/g], // loopback is local
  ['a signed token', /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}/g],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/g],
  ['a service key', /\b(?:sk-(?:ant-|proj-)?[\w-]{20,}|[sr]k_live_\w{16,}|AKIA[0-9A-Z]{16}\b|xox[abprs]-[\w-]{10,}|AIza[\w-]{35})/g]
];
// Files without quotes round a value: NAME: value or NAME=value on a line of its own.
const BARE = ['a named secret', new RegExp(`(?:^|[\\s;])[\\w-]*${NAMED}\\s*[:=]\\s*(?<v>[\\w+/.-]{12,})(?=\\s|$)`, 'gim')];
const isBare = (f) => /\.(ya?ml|env|example|toml|ini|conf|sh)$|(^|\/)Dockerfile/.test(f);
/** Judged on the value itself, never on what stands beside it. An interpolated value holds no secret here. */
const ALLOW = [/change-me/, /^0{64}$/, /^\d{1,3}:0{64}$/, /\$\{/];
/** Made up, read one by one (31 Dec 2026), whole values only, and only where no real one belongs: tests, CI and the developer scripts. */
const MADE_UP = new Set(['ci-session-secret-32-chars-minimum-x', 'unit-test-session-secret-32-chars-min-x', 'ci-owner-pass', 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', 'words-that-must-not-be-logged-', 'local-mod-synthetic', 'long-enough-pass']);
const isPractice = (f) => /^(tests|\.github\/workflows|scripts\/dev)\//.test(f);

for (const f of tracked) {
  if (f === 'package-lock.json') continue; // checksums and registry addresses only
  const abs = path.join(ROOT, f);
  if (!fs.lstatSync(abs, { throwIfNoEntry: false })?.isFile()) continue;
  const data = fs.readFileSync(abs);
  if (data.includes(0)) continue; // not text
  const text = data.toString('utf8');
  for (const [what, re] of isBare(f) ? [...SUSPICIOUS, BARE] : SUSPICIOUS) {
    for (const m of text.matchAll(re)) {
      const v = m.groups?.v ?? m[0];
      // where, never what: the build log is public
      if (!ALLOW.some((a) => a.test(v)) && !(isPractice(f) && MADE_UP.has(v))) failures.push(`${f}:${text.slice(0, m.index).split('\n').length}: ${what}`);
    }
  }
}

// client code must never read a secret: no PUBLIC_-exposed secret names
for (const f of tracked.filter((f) => f.startsWith('src/') && !f.includes('lib/server'))) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  // L722 (SvelteKit 3): the private env is `$app/env/private`, read through the seam src/lib/server/private-env.ts
  if (/\$env\/(static|dynamic)\/private|\$app\/env\/private|private-env/.test(text) && !f.endsWith('.server.ts') && !f.includes('service-worker') && f !== 'src/env.ts') // src/env.ts: Kit 3's server-only declaration file
    failures.push(`${f}: imports private env outside lib/server or *.server.ts`);
}

// L722: ONE seam. Only src/lib/server/private-env.ts imports Kit's private env; everything else imports the seam, so a
// test that mocks the seam cannot be bypassed by a direct import (which would silently test against the real env).
for (const f of tracked.filter((f) => f.startsWith('src/') && f !== 'src/lib/server/private-env.ts')) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (/from\s+['"](\$env\/(static|dynamic)\/private|\$app\/env\/private)['"]/.test(text))
    failures.push(`${f}: imports Kit's private env directly; import { env } from '$lib/server/private-env.js' instead (L722)`);
}

if (failures.length) {
  console.error('secret-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('secret-scan OK');
