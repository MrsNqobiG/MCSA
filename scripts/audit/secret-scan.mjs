#!/usr/bin/env node
/**
 * secret-scan — no secret in the repo, no .env tracked, no suspicious literals
 * in code (CLAUDE.md §4). Mechanical: catches what it greps for, nothing more.
 *
 * CI-F3/F4/F5 (corrector A, 19 Dec 2026): it now scans EVERY tracked text file (tests/, .github/ and docs
 * included, not five folders), judges EVERY match of each pattern (not only the first: an allow-listed
 * placeholder earlier in a file no longer hides a real secret after it), refuses any tracked .env* other than
 * .env.example, and knows the private-key, JWT and vendor-token shapes whatever the variable is called.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
let failures = [];

const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
// .env, .env.production, config/.env.local … every tracked env file but the documented template
for (const f of tracked) {
  const base = path.posix.basename(f);
  if (/^\.env(\..+)?$/.test(base) && base !== '.env.example') failures.push(`${f}: an env file is tracked by git`);
}

const SUSPICIOUS = [
  /(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*['"][A-Za-z0-9+/_.-]{12,}['"]/gi,
  /FIELD_KEYS\s*[:=]\s*['"]?\d{1,3}:[0-9a-f]{64}/gi, // the MCS2 key ring: its name ends in neither "key" nor "secret"
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/g, // PKCS#1 (RSA/EC/DSA), PKCS#8 (bare, ENCRYPTED), OpenSSH, PGP
  /postgres(?:ql)?:\/\/[^'"\s]*:[^'"\s]*@(?!localhost|127\.0\.0\.1)/g, // credentials to a non-local host (loopback is local)
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, // a JWT (header.payload.signature), any name
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/g, // GitHub tokens
  /\bsk-(?:ant-|proj-|live_|test_)?[A-Za-z0-9_-]{20,}/g, // Anthropic / OpenAI / Stripe-style secret keys
  /\bAKIA[0-9A-Z]{16}\b/g, // AWS access key id
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g, // Slack tokens
  /\bAIza[0-9A-Za-z_-]{35}\b/g // Google API key
];
// Reviewed synthetic test values (each one exact, not a prefix, so a real secret cannot borrow the allowance).
const SYNTHETIC = ['unit-test-session-secret-32-chars-min-x'];
const ALLOW = [/change-me/, /0{64}/, new RegExp(`['"](?:${SYNTHETIC.join('|')})['"]$`), /EXCLUDED\.pass_hash/, /pass_hash/, /code_hash/, /PASSWORD '\$\{/, /\$\{/ /* an interpolated template holds no literal credential */];
// Not text, or not ours: skipped by extension. The lockfile holds only registry URLs and integrity hashes.
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|docx|zip|gz|br|wasm|mp3|mp4|webm)$/i;
const SKIP_FILES = new Set(['package-lock.json']);

let scanned = 0;
for (const f of tracked) {
  if (BINARY.test(f) || SKIP_FILES.has(f)) continue;
  const abs = path.join(ROOT, f);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
  const buf = fs.readFileSync(abs);
  if (buf.includes(0)) continue; // binary
  const text = buf.toString('utf8');
  scanned++;
  for (const re of SUSPICIOUS) {
    for (const m of text.matchAll(re)) {
      if (!ALLOW.some((a) => a.test(m[0]))) failures.push(`${f}: suspicious literal ${JSON.stringify(m[0].slice(0, 24) + '…')}`);
    }
  }
}

// client code must never read a secret: no PUBLIC_-exposed secret names
for (const f of tracked.filter((f) => f.startsWith('src/') && !f.includes('lib/server'))) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (/\$env\/(static|dynamic)\/private/.test(text) && !f.endsWith('.server.ts') && !f.includes('service-worker'))
    failures.push(`${f}: imports private env outside lib/server or *.server.ts`);
}

if (failures.length) {
  console.error('secret-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`secret-scan OK (${scanned} tracked text files)`);
