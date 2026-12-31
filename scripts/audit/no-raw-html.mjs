#!/usr/bin/env node
/**
 * no-raw-html — any raw-HTML rendering path is a build failure (CLAUDE.md §4):
 * user text renders as text, always. Svelte escapes by default; {@html} is the
 * escape hatch, so its presence anywhere in src/ fails the build. innerHTML /
 * insertAdjacentHTML / document.write likewise.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const failures = [];
const PATTERNS = [
  /\{@html/, /bind:(inner|outer)HTML/, /insertAdjacentHTML/, /document\.write(ln)?\s*\(/, /createContextualFragment/, /\b(set|parse)HTMLUnsafe\b/,
  /\b(inner|outer)HTML(['"`]\s*\])?\s*(\+|\|\||\?\?|&&)?=(?!=)/, // el.innerHTML = x, += x, el['innerHTML'] = x; not == or ===
  /\bsrcdoc\b/i // a frame whose page is made from a string
];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(svelte|html|[cm]?[jt]sx?)$/.test(p)) yield p;
  }
}
for (const f of walk(path.join(ROOT, 'src'))) {
  const text = fs.readFileSync(f, 'utf8');
  for (const re of PATTERNS) {
    if (re.test(text)) failures.push(`${path.relative(ROOT, f)}: matches ${re}`);
  }
}
if (failures.length) {
  console.error('no-raw-html FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('no-raw-html OK');
