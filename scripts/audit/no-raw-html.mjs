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
// L903b: += forms, outerHTML, srcdoc and the newer HTML sinks too (the Semgrep rule does not parse .svelte <script> blocks)
const PATTERNS = [/\{\s*@html/, /\bbind:innerHTML\b/, /\binnerHTML\s*\+?=/, /\bouterHTML\s*\+?=/, /\bsrcdoc\s*=/, /insertAdjacentHTML/, /setHTMLUnsafe/, /\[\s*['"](inner|outer)HTML['"]\s*\]\s*\+?=/, /setAttribute\(\s*['"](srcdoc|innerHTML)['"]/, /\b(inner|outer)HTML\s*:/, /createContextualFragment/, /document\.write\s*\(/];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(svelte|ts|js)$/.test(p)) yield p;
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
