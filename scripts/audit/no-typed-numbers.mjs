#!/usr/bin/env node
/**
 * no-typed-numbers — L90 (CLAUDE.md §2: "You never type a helpline number from memory"; START §3; Amendment 02 §2.4).
 * Crisis and phone numbers live only in docs/extracted/crisis-lines.json (and the GBV row's programmatic copy);
 * code, tests and config read them from there. Fails on a phone-shaped literal in hand-written source:
 *   tel: followed by 5+ digits · wa.me/ followed by 8+ digits · SA-style digit groups ("0xx xxx xxxx", "0xxx xxx xxx")
 * Generated files (src/lib/generated, src/lib/mockup, static/help-card.html) are produced from the source and skipped.
 * ALLOW lists the deliberate exceptions, each with its reason. Static: it catches the shapes it greps for.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIRS = ['src', 'tests', 'scripts', 'tools', 'config', 'static', 'db'];
// CI-F7 (corrector A, 19 Dec 2026): src/lib/mockup is no longer skipped as a folder. Only the four files
// tools/convert-mockup.mjs writes there are generated; a hand-written file beside them is scanned.
const SKIP = [
  /^src[\\/]lib[\\/]generated[\\/]/,
  /^src[\\/]lib[\\/]mockup[\\/](?:Phone\.svelte|logic\.js|copy-defaults\.json|conversion-report\.json)$/,
  /^static[\\/]help-card\.html$/,
  /^static[\\/]avatars[\\/]/
];
const EXT = /\.(ts|js|mjs|cjs|svelte|json|html|sql|css|ya?ml|toml|txt|env)$/; // CI-F7: YAML/TOML config too
const PATTERNS = [
  /tel:\+?\d{5,}/g,
  /wa\.me\/\d{8,}/g,
  /\b0\d{2,3}[ -]\d{3}[ -]\d{3,4}\b/g, // SA-style digit groups
  /(?<![\w.-])0\d{9}(?![\w.-])/g, // CI-F7: a contiguous 10-digit SA number
  /\+27[ -]?\(?\d{1,3}\)?[ -]?\d{3}[ -]?\d{3,4}\b/g, // CI-F7: the international form
  // CI-F7: a short code (3–6 digits) as the value of a phone-ish key: number, phone, tel, dial, line, sms, whatsapp, call
  /\b(?:number|phone|tel|dial|line|sms|whatsapp|call)[A-Za-z_]*['"]?\s*[:=]\s*['"`]\+?\d[\d ]{2,}['"`]/gi
];
/** file → reason. Each entry is reviewed; a new one needs a ledger line. */
const ALLOW = {
  'tools/extract-mockup.mjs': 'drift guard: the extractor fails if the mock-up\'s six hrefs ever change; an expected value read from its own output would be circular',
  'docs/extracted/overrides/crisis-lines.override.json': 'the label override matches a row by href (copied from crisis-lines.json, never a new number)',
  'config/gbv.v0.json': 'not a number source; listed only if it ever carries one',
};

const fails = [];
let files = 0;
const walk = (rel) => {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.name === 'node_modules' || SKIP.some((s) => s.test(r))) continue;
    if (e.isDirectory()) { walk(r); continue; }
    if (!EXT.test(e.name)) continue;
    const key = r.replace(/\\/g, '/');
    if (ALLOW[key]) continue;
    files++;
    const lines = fs.readFileSync(path.join(ROOT, r), 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const p of PATTERNS) for (const m of line.matchAll(p)) fails.push(`${key}:${i + 1}: phone-shaped literal "${m[0].replace(/\d/g, '•')}"`);
    });
  }
};
for (const d of DIRS) walk(d);
if (fails.length) { console.error('FAIL no-typed-numbers — read numbers from docs/extracted/crisis-lines.json (tests: tests/e2e/lines.ts)\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS no-typed-numbers — ${files} hand-written files carry no phone-shaped literal (${Object.keys(ALLOW).length} reviewed exceptions)`);
