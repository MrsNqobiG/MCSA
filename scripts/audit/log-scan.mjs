#!/usr/bin/env node
/**
 * log-scan — no content-bearing logs (CLAUDE.md §4): console.* is forbidden in
 * src/ outside the sanctioned logger (src/lib/server/log.ts), whose field
 * whitelist is the actual control. Mechanical check only — it cannot prove a
 * whitelisted field never carries content; that stays a review item.
 *
 * CI-F8/F9/F10 (corrector A, 19 Dec 2026). The gate now also holds:
 *  - EVERY console method (trace, dir, table, assert, group, …) and console[...] is forbidden, and so are
 *    process.stdout.write / process.stderr.write — the old list knew five methods only.
 *  - the logger's `msg` must be ONE string literal in event-name form (`snake_case`): no concatenation, no
 *    template, no variable. A free-text msg is never sanitised, so it was a way round the whitelist.
 *  - a field value may not name content: body, text, content, message, note, words, reply, comment,
 *    description, title, passphrase, password, token, cookie, header(s), authorization, mood, checkin, value.
 *    The runtime logger (log.ts) also drops a non-event msg and any string value that is not a short slug.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const failures = [];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(svelte|ts|js|mjs|cjs|jsx|tsx)$/.test(p)) yield p;
  }
}

const RAW = [
  [/\bconsole\s*(?:\.\s*[A-Za-z_$]+\s*(?:\(|\.\s*(?:call|apply|bind)\b)|\[)/, 'raw console — use src/lib/server/log.ts'],
  [/\bprocess\s*\.\s*(?:stdout|stderr)\s*\.\s*write\b/, 'process.stdout/stderr.write — use src/lib/server/log.ts']
];
const CONTENT = /\b(?:body|text|content|message|messages|note|notes|words|reply|comment|comments|description|title|passphrase|password|token|cookies?|headers?|authorization|mood|checkin\w*|value|values|draft|entry)\b/i;

/** The argument text of the call whose "(" is at index `open`, or null if unbalanced. */
function args(text, open) {
  let depth = 0, q = null;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return text.slice(open + 1, i);
  }
  return null;
}
const stripStrings = (s) => s.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");

for (const f of walk(path.join(ROOT, 'src'))) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel === 'src/lib/server/log.ts') continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const [re, why] of RAW) if (re.test(text)) failures.push(`${rel}: ${why}`);
  for (const m of text.matchAll(/\blog\s*\.\s*(?:info|warn|error)\s*\(/g)) {
    const line = text.slice(0, m.index).split('\n').length;
    const a = args(text, m.index + m[0].length - 1);
    if (a === null) { failures.push(`${rel}:${line}: log call not parseable`); continue; }
    const first = a.match(/^\s*(['"])([a-z0-9_]+)\1\s*(?:,|$)/);
    if (!first) { failures.push(`${rel}:${line}: log msg must be one snake_case string literal (an event name), never built from data`); continue; }
    const rest = stripStrings(a.slice(first[0].length));
    const hit = rest.match(CONTENT);
    if (hit) failures.push(`${rel}:${line}: log field carries a content-bearing value ("${hit[0]}")`);
  }
}
if (failures.length) {
  console.error('log-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('log-scan OK');
