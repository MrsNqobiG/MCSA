#!/usr/bin/env node
/**
 * plan-tracker — L90: the v2 work register (config/plan-tracker.v0.json, from Amendment 02 + Annex B) stays whole
 * and honest. Fails if:
 *   1. the register holds fewer Annex B rows than Annex B has (337 on 7 Nov 2026) — a row was dropped;
 *   2. a row has an unknown status, or a do-not-build row is anything but "never";
 *   3. a "done" row names no evidence, or names an evidence path that does not exist;
 *   4. a "parked" row has no note saying what it waits for.
 * It checks the register's bookkeeping, not that the work is good — the evidence files carry that.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const FILE = path.join(ROOT, 'config', 'plan-tracker.v0.json');
const ANNEX_B_ROWS = 337; // AMENDMENT_02 §9 / Annex B totals (230 S + 64 E + 43 G)
const STATUSES = new Set(['todo', 'in-progress', 'done', 'parked', 'never', 'rule']);
if (!fs.existsSync(FILE)) { console.error('FAIL plan-tracker: config/plan-tracker.v0.json missing (run node tools/gen-plan-tracker.mjs)'); process.exit(1); }
const doc = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const fails = [];
const annex = doc.rows.filter((r) => /^[SEG]-\d{3}$/.test(r.id));
// Count distinct ids, not rows: 337 copies of one id is one row (findings round 3).
const annexIds = new Set(annex.map((r) => r.id));
if (annexIds.size < ANNEX_B_ROWS) fails.push(`only ${annexIds.size} of ${ANNEX_B_ROWS} Annex B rows are in the register`);
const seen = new Set();
for (const r of doc.rows) { if (seen.has(r.id)) fails.push(`${r.id}: duplicate id in the register`); seen.add(r.id); }
for (const r of doc.rows) {
  if (!STATUSES.has(r.status)) fails.push(`${r.id}: unknown status "${r.status}"`);
  if (r.phase === 'never' && r.status !== 'never') fails.push(`${r.id}: on the do-not-build register but marked "${r.status}"`);
  if (r.status === 'done') {
    if (!r.evidence?.length) fails.push(`${r.id}: done with no evidence`);
    for (const e of r.evidence ?? []) {
      // Evidence must be a file inside the repository: not the root, not a folder, not a path outside.
      const abs = typeof e === 'string' && e ? path.resolve(ROOT, e) : null;
      const rel = abs ? path.relative(ROOT, abs) : '';
      if (!abs || !fs.existsSync(abs)) fails.push(`${r.id}: evidence ${e} does not exist`);
      else if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) fails.push(`${r.id}: evidence ${e} is outside the repository`);
      else if (!fs.statSync(abs).isFile()) fails.push(`${r.id}: evidence ${e} is not a file`);
    }
  }
  if (r.status === 'parked' && !r.note) fails.push(`${r.id}: parked with no note of what it waits for`);
}
if (fails.length) { console.error('FAIL plan-tracker\n  ' + fails.join('\n  ')); process.exit(1); }
const c = (s) => doc.rows.filter((r) => r.status === s).length;
console.log(`PASS plan-tracker — ${doc.rows.length} rows (${annex.length} Annex B): done ${c('done')}, in progress ${c('in-progress')}, parked ${c('parked')}, todo ${c('todo')}, never ${c('never')}, rules ${c('rule')}`);
