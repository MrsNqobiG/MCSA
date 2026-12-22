#!/usr/bin/env node
// Mark tracker rows without hand-editing JSON. Then run: node tools/gen-plan-tracker.mjs
// Usage: node scripts/dev/tracker-mark.mjs <status> <note> <evidence,comma,separated> <id> [<id>...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const [status, note, evidence, ...ids] = process.argv.slice(2);
if (!status || !ids.length) { console.error('usage: tracker-mark <status> <note> <evidence,csv> <id>...'); process.exit(2); }
const F = 'config/plan-tracker.v0.json';
const t = JSON.parse(readFileSync(F, 'utf8'));
const paths = evidence ? evidence.split(',') : [];
for (const p of paths) if (!existsSync(p)) { console.error(`no such evidence path: ${p}`); process.exit(1); }
for (const id of ids) {
  const r = t.rows.find((x) => x.id === id);
  if (!r) { console.error(`no such row: ${id}`); process.exit(1); }
  Object.assign(r, { status, evidence: paths, note });
  console.log(`${id} -> ${status}`);
}
writeFileSync(F, JSON.stringify(t, null, 2) + '\n');
