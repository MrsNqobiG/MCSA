#!/usr/bin/env node
/**
 * token-diff — component colours ⊆ generated tokens ⊆ docs/extracted/tokens.json
 * (CLAUDE.md §2). Hand-written hex anywhere in src/ (outside the generated module)
 * is a build failure. The crisis card's colours are checked against tokens too.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const failures = [];

const source = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'tokens.json'), 'utf8'));
const allowed = new Set(
  [...Object.values(source.palette), ...source.moods.map((m) => m.color), '#fff', '#ffffff'].map((c) => c.toLowerCase())
);

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

// 1. generated tokens ⊆ source doc
const genPath = path.join(ROOT, 'src', 'lib', 'generated', 'tokens.css');
if (fs.existsSync(genPath)) {
  for (const hex of fs.readFileSync(genPath, 'utf8').match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) {
    if (!allowed.has(hex.toLowerCase())) failures.push(`generated tokens.css has non-source colour ${hex}`);
  }
} else failures.push('src/lib/generated/tokens.css missing — run npm run gen');

// 2. no raw hex in handwritten src (generated dir exempt — it IS the tokens module)
for (const f of walk(path.join(ROOT, 'src'))) {
  if (f.includes(path.join('lib', 'generated'))) continue;
  if (!/\.(svelte|ts|css|html)$/.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const hex of text.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) {
    const h = hex.toLowerCase();
    if (h === '#f0e8de' && f.endsWith('app.html')) continue; // theme-color meta = PAPER, from tokens
    failures.push(`${path.relative(ROOT, f)}: hand-written colour ${hex} — import the tokens module instead`);
  }
}

// 3. crisis card colours ⊆ tokens
const card = path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html');
if (fs.existsSync(card)) {
  for (const hex of fs.readFileSync(card, 'utf8').match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) {
    if (!allowed.has(hex.toLowerCase())) failures.push(`crisis card has non-token colour ${hex}`);
  }
} else failures.push('src/lib/generated/crisis-card.html missing — run npm run gen');

if (failures.length) {
  console.error('token-diff FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('token-diff OK');
