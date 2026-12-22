#!/usr/bin/env node
/**
 * gen-plan-tracker — L90: the v2 work list as a tracked register, so "nothing is lost" is checked by script,
 * not by memory. Sources (the operator's handoff pack, kept outside git in handoff/):
 *   - Amendment 02 §5 Phase 1 items 1–18 (named below, wording shortened from the amendment);
 *   - Annex B: every row the six inventories marked NOT COVERED (337 rows), with the phase Annex B gives it.
 * Writes config/plan-tracker.v0.json (statuses survive re-generation) and docs/plan/v2-tracker.md.
 * Statuses: todo | in-progress | done | parked | never (do-not-build register) | rule (standing rule).
 * A "done" row must name evidence paths that exist (scripts/audit/plan-tracker.mjs checks).
 *
 * Usage: node tools/gen-plan-tracker.mjs [path/to/ANNEX_B_coverage_map.md]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const annexPath = process.argv[2] ?? path.join(ROOT, 'handoff', 'plan_annexes', 'ANNEX_B_coverage_map.md');
const OUT = path.join(ROOT, 'config', 'plan-tracker.v0.json');
const MD = path.join(ROOT, 'docs', 'plan', 'v2-tracker.md');
if (!fs.existsSync(annexPath)) { console.error(`gen-plan-tracker: Annex B not found at ${annexPath}`); process.exit(2); }

/** Amendment 02 §5, Phase 1 "What to do, in order" — the order is the operator's (29 Oct) as the amendment sets it. */
const PHASE1 = [
  ['A2-P1-01', 'Guard tests: help-first every route; /help JS off + offline + <50 KB; stale-cache card replacement + checked date; record whether CDP throttling reaches service-worker requests (S-115)'],
  ['A2-P1-02', 'MCS2 encryption format (WP-3 / DSD D1), built alone just before the first unit that writes a new encrypted field'],
  ['A2-P1-03a', 'Step-up 1: DG1 duplicate guard (client_ref)'],
  ['A2-P1-03b', 'Step-up 2: queue order crisis → consent → check-in'],
  ['A2-P1-03c', 'Step-up 3: F-009 A+B offline crisis ticket'],
  ['A2-P1-03d', 'Step-up 4: shared rate limits and flood protection (never refuse a crisis ticket)'],
  ['A2-P1-03e', 'Step-up 5: run-once jobs (advisory xact locks)'],
  ['A2-P1-03f', 'Step-up 6: booking times'],
  ['A2-P1-04', 'Tier-1 alert outbox (push → SMS → escalation; senders are §12.3 asks)'],
  ['A2-P1-04b', 'NEVER_SHED: the /expert prefix and GET /api/me (method-aware; /api/me/export still sheds)'],
  ['A2-P1-04c', 'Game day "database stalls" (a socket that accepts and never answers; one that resets)'],
  ['A2-P1-05', 'Help card right after the heaviest-face tap (C31)'],
  ['A2-P1-06', 'DG2: one tab sends at a time (S-184)'],
  ['A2-P1-07', 'WP-1 pseudonymisation of audit actors (before item 8)'],
  ['A2-P1-08', 'Per-item typed reason (MP #11) and F-008 distress outcomes (S-121, S-129–S-132)'],
  ['A2-P1-09', 'Distress queue narrowed to the 31 Oct ruling; first the held anger/harm-at-home route and "needs a care person" escalation'],
  ['A2-P1-10', 'Worried-flag routing and ticket closing/outcomes'],
  ['A2-P1-11', 'Ask-first notice and care thread; gameday "claimed, then silent" and "database restart"'],
  ['A2-P1-12', 'Honest copy (MP #12–#15, "Supervised weekly", softened consent line)'],
  ['A2-P1-13', 'WhatsApp tick model for send status (no "Seen by a counsellor")'],
  ['A2-P1-14', 'Queued writes bound to the account; offline logout finishes on signal; staff claim double-submit guard'],
  ['A2-P1-15', 'Lock-screen notification matrix: nothing reveals a pending crisis'],
  ['A2-P1-16', 'Help outside the app: hand-off/GBV routing checks; wrong-number procedure; "This number didn\'t work"; no-app fallback (proposal)'],
  ['A2-P1-17', 'STPA rows (UCA-21) and the misspelling-proof matcher (English first)'],
  ['A2-P1-18', 'Rule: PHQ-9 item 9 > 0 goes straight to a human, whenever the PHQ-9 is built'],
];

/** Amendment 02 §5 Phase 4 items that have no Annex B row of their own (rows with an Annex B id — E-162, E-064, S-207, S-097, S-538, G-0xx … — are tracked there). */
const PHASE4 = [
  ['A2-P4-U3', 'Offline demo U3: write-endpoint inventory (queue / needs signal / staff online-only)'],
  ['A2-P4-U4', 'Offline demo U4: posts queued offline (after F-009)'],
  ['A2-P4-U5', 'Offline demo U5: other writes queued offline'],
  ['A2-P4-U7', 'Offline demo U7: last-seen data kept encrypted on the phone'],
  ['A2-P4-U9', 'Offline demo U9: manifest and a neutral install icon'],
  ['A2-P4-U10', 'Offline demo U10: five-browser offline sweep'],
  ['A2-P4-U11', 'Offline demo U11: USB rehearsal (runbook; the rehearsal and the backup video are for the operator)'],
  ['A2-P4-HOME', 'Signed-in men land on Home, not the landing page (L88)'],
  ['A2-P4-MERGE', 'Merge the plan into Showcase Readiness v2'],
  ['A2-P4-PATHS', 'One perfect path per role (about 5 screens each) plus the help path and failure handling, defined first (A1-14, E-011)'],
  ['A2-P4-SCRIPT', 'Cut the demo script to about 6 minutes (G1-46)'],
  ['A2-P4-FALSE', 'Honesty report of the false lines on screen (G1-50, G1-54), and the lines removed'],
  ['A2-P4-AI', 'AI showcase, the 17 Oct set: matcher, crisis-path proof and property tests, signal-aware delivery, staffing maths, off-path models (no LLM)'],
  ['A2-P4-SEC', 'Security units S1–S6, if approved (Amendment 01 §4b)'],
  ['A2-P4-RCON', 'Non-AI research console on synthetic aggregate data (G1-57; 31 Oct)'],
  ['A2-P4-RTOPIC', 'Off-app research-topic demo on synthetic aggregates (31 Oct)'],
];

const phaseOf = (placement) => {
  const p = placement.trim();
  if (/^Phase \d+$/.test(p)) return p;
  if (/Do-not-build/.test(p)) return 'never';
  if (/Standing rule/.test(p)) return 'rule';
  if (/Track D/.test(p)) return 'Track D';
  throw new Error(`unknown placement "${p}"`);
};

const rows = [];
for (const [id, what] of PHASE1) rows.push({ id, what, source: 'AMENDMENT_02 §5 Phase 1', phase: 'Phase 1' });
for (const [id, what] of PHASE4) rows.push({ id, what, source: 'AMENDMENT_02 §5 Phase 4', phase: 'Phase 4' });
for (const line of fs.readFileSync(annexPath, 'utf8').split('\n')) {
  const m = line.match(/^\| ([SEG]-\d{3}) \| (.*) \| (.*) \| (.*) \|\s*$/);
  if (m) rows.push({ id: m[1], what: m[2].trim(), source: m[3].trim(), phase: phaseOf(m[4]) });
}
const ids = new Set();
for (const r of rows) { if (ids.has(r.id)) { console.error(`duplicate id ${r.id}`); process.exit(1); } ids.add(r.id); }

const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { rows: [] };
const keep = new Map(prev.rows.map((r) => [r.id, r]));
const out = rows.map((r) => {
  const p = keep.get(r.id);
  const status = p?.status ?? (r.phase === 'never' ? 'never' : r.phase === 'rule' ? 'rule' : 'todo');
  return { ...r, status, evidence: p?.evidence ?? [], note: p?.note ?? '' };
});
const annexRows = out.filter((r) => /^[SEG]-/.test(r.id)).length;
const doc = {
  _note: 'Generated by tools/gen-plan-tracker.mjs from Amendment 02 Phase 1 and Annex B (handoff/plan_annexes). Edit status/evidence/note only; re-run the generator to refresh the rows.',
  annexBRows: annexRows,
  rows: out,
};
fs.mkdirSync(path.dirname(MD), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(doc, null, 2) + '\n');

const by = {};
for (const r of out) (by[r.phase] ??= []).push(r);
const order = ['Phase 0', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Phase 5', 'Phase 6', 'Phase 7', 'Phase 8', 'Phase 9', 'Phase 10', 'Track D', 'rule', 'never'];
let md = `# MCSA v2 tracker (generated — do not edit; edit config/plan-tracker.v0.json status/evidence/note)\n\n`;
md += `Rows: ${out.length} (Amendment 02 Phase 1 items: ${out.length - annexRows}; Annex B rows: ${annexRows}).\n\n| Phase | todo | in-progress | done | parked | never/rule |\n|---|---|---|---|---|---|\n`;
for (const ph of order) {
  const rs = by[ph] ?? [];
  const c = (s) => rs.filter((r) => r.status === s).length;
  md += `| ${ph} | ${c('todo')} | ${c('in-progress')} | ${c('done')} | ${c('parked')} | ${c('never') + c('rule')} |\n`;
}
for (const ph of order) {
  if (!by[ph]) continue;
  md += `\n## ${ph}\n\n| ID | Status | What | Source | Evidence / note |\n|---|---|---|---|---|\n`;
  for (const r of by[ph]) md += `| ${r.id} | ${r.status} | ${r.what.replace(/\|/g, '\\|')} | ${r.source.replace(/\|/g, '\\|')} | ${[...r.evidence.map((e) => '`' + e + '`'), r.note].filter(Boolean).join('; ')} |\n`;
}
fs.writeFileSync(MD, md);
console.log(`gen-plan-tracker: ${out.length} rows (${annexRows} from Annex B) → config/plan-tracker.v0.json, docs/plan/v2-tracker.md`);
