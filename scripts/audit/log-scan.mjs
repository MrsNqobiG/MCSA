#!/usr/bin/env node
/**
 * log-scan — no content-bearing logs (CLAUDE.md §4): console.* is forbidden in
 * src/ outside the sanctioned logger (src/lib/server/log.ts), whose field
 * whitelist is the actual control. Mechanical check only — it cannot prove a
 * whitelisted field never carries content; that stays a review item.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const failures = [];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(svelte|ts|js)$/.test(p)) yield p;
  }
}
for (const f of walk(path.join(ROOT, 'src'))) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel === 'src/lib/server/log.ts') continue;
  const text = fs.readFileSync(f, 'utf8');
  if (/console\.(log|info|warn|error|debug)\s*\(/.test(text)) failures.push(`${rel}: raw console.* — use src/lib/server/log.ts`);
}
if (failures.length) {
  console.error('log-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('log-scan OK');
