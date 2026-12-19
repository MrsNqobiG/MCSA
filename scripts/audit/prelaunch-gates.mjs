#!/usr/bin/env node
/**
 * prelaunch-gates — L713. Folded from Gemini batch 28 (tools/release-readiness.mjs + config/prelaunch-gates.v0.json);
 * the rest of that tool rested on the rejected six-store schema and is not carried over (review/ci-triage.md).
 *
 * Checks config/prelaunch-gates.v0.json, the list of human / clinical / legal / organisational sign-offs needed
 * before any real man uses MCSA:
 *   1. every gate has a unique kebab-case id, a title, an owner, and boolean blockingForProduction + signedOff;
 *   2. provenance: source.file exists and source.quote appears in it word for word (whitespace-normalised) —
 *      so a gate cannot cite a document that does not say it (CLAUDE.md ground rule 1: never invent facts);
 *   3. only a person signs: signedOff true needs signoff {by, on (YYYY-MM-DD, not in the future), evidence (a file
 *      that exists)}; signedOff false must carry no signoff.
 * Default mode PASSES with gates open and prints how many would block production. With --production it FAILS
 * while any blocking gate is open (npm run prelaunch:production — for the operator before launch; never in CI's
 * audit:all, where it would always be red by design).
 * --file <path> checks another manifest (used by tests/unit/prelaunch-gates-audit.test.ts for seeded violations).
 * Static: it checks what it reads. It cannot tell whether a signature is genuine — a person can.
 *
 * CI-F18..F21 (corrector A, 19 Dec 2026). The manifest could weaken itself: cite itself or the builder's notes as
 * its source, retitle a gate so it no longer says what its quote says, flip every gate to non-blocking, or delete
 * 17 of 18 and sign the last; and a signoff could be dated 31 Feb or point its evidence outside the repo or at
 * the manifest. Now:
 *   4. LOCK below is the reviewed gate set: every locked id must be present, blocking, cite its locked source file
 *      and keep its locked title. The manifest carries sign-off state; it cannot change what must be signed.
 *      Adding or changing a gate is a reviewed edit to this file (and a ledger line), never to the manifest alone.
 *   5. a source must be a project document (CLAUDE.md, docs/, operator/); never config/, review/, handoff/, the
 *      ledger, the session file, or the manifest itself;
 *   6. signoff.on must be a real calendar day; signoff.evidence must be a file inside the repository and not the
 *      manifest.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const args = process.argv.slice(2);
const production = args.includes('--production');
const fi = args.indexOf('--file');
const FILE = fi >= 0 ? path.resolve(args[fi + 1]) : path.join(ROOT, 'config', 'prelaunch-gates.v0.json');

/** id, source file, title — reviewed 19 Dec 2026 against config/prelaunch-gates.v0.json at 615e95c (L713). */
const LOCK = [
  ["information-officer", "docs/converted/MCSA_Data-Lifecycle.md", "Information Officer named and registered with the Information Regulator"],
  ["s22-procedure", "docs/converted/MCSA_Data-Lifecycle.md", "POPIA s22 breach-notification procedure via the eServices portal"],
  ["operator-agreements", "docs/converted/MCSA_Data-Lifecycle.md", "Operator agreements with every processor (the host, at minimum)"],
  ["pia", "docs/converted/MCSA_Data-Lifecycle.md", "Personal Information Impact Assessment"],
  ["incident-runbook-rehearsed", "docs/converted/MCSA_Data-Lifecycle.md", "One-page incident runbook rehearsed (docs/runbooks/breach.md; tabletop in docs/runbooks/game-day.md)"],
  ["backup-restore-drill", "docs/converted/MCSA_Data-Lifecycle.md", "A backup restored at least once (then quarterly)"],
  ["crisis-number-redial", "CLAUDE.md", "Crisis numbers re-verified by a person: the five helplines dialled, police and ambulance checked against their official published source; each then marked verified with its source and date"],
  ["pentest", "docs/submission/HONESTY_REPORT.md", "Independent security audit and penetration test"],
  ["clinician-signoff", "docs/submission/HONESTY_REPORT.md", "A clinician's signature on every ⟦CLINICIAN-UNSIGNED⟧ config (lexicon, thresholds, check-in scale, crisis wording)"],
  ["retention-durations", "CLAUDE.md", "Retention durations for clinical, crisis, DM and recording data"],
  ["s72-cross-border", "CLAUDE.md", "POPIA s72 cross-border opinion for the chosen hosting region"],
  ["on-call-roster", "docs/submission/HONESTY_REPORT.md", "A real on-call roster (the demo roster is synthetic)"],
  ["gbv-review", "docs/submission/HONESTY_REPORT.md", "GBV-sector review of the GBV lexicon, routing copy and handling"],
  ["native-speaker-review", "docs/submission/HONESTY_REPORT.md", "Native-speaker review of every non-English string"],
  ["talkback-pass", "docs/submission/HONESTY_REPORT.md", "A TalkBack pass on the key flows, on a real phone"],
  ["regulatory-adviser", "operator/OPERATOR_DECISIONS_2026-10-19.md", "Regulatory adviser on pro trend-monitoring and condition programmes (MHRA flag; SAHPRA)"],
  ["hpcsa-rule-3-2", "operator/OPERATOR_DECISIONS_2026-10-19.md", "Lawyer check of pro cards and referrals against HPCSA Rule 3(2) (canvassing and touting)"],
  ["cpa-s35-man-power", "operator/OPERATOR_DECISIONS_2026-10-19.md", "Lawyer confirms whether Consumer Protection Act s35 applies to Man Power"]
];
const SOURCE_OK = (/** @type {string} */ rel) =>
  (rel === 'CLAUDE.md' || rel.startsWith('docs/') || rel.startsWith('operator/')) &&
  !/^(config|review|handoff)\//.test(rel) && !['BUILD_LEDGER.md', 'SESSION_STATE.md'].includes(rel);
const MANIFESTS = new Set([path.join(ROOT, 'config', 'prelaunch-gates.v0.json')]);
const realDay = (/** @type {string} */ d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(d + 'T00:00:00Z');
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
};

const fails = [];
const norm = (/** @type {string} */ s) => s.replace(/\s+/g, ' ').trim();

/** @type {any} */
let manifest;
try { manifest = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch (e) { console.error(`FAIL prelaunch-gates — cannot read ${path.relative(ROOT, FILE)}: ${/** @type {Error} */ (e).message}`); process.exit(1); }

const gates = Array.isArray(manifest?.gates) ? manifest.gates : null;
if (!gates || !gates.length) fails.push('no gates array (or it is empty)');

const seen = new Set();
const today = new Date().toISOString().slice(0, 10);
for (const [i, g] of (gates ?? []).entries()) {
  const id = typeof g?.id === 'string' ? g.id : `#${i}`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fails.push(`${id}: id must be kebab-case`);
  if (seen.has(id)) fails.push(`${id}: duplicate id`);
  seen.add(id);
  for (const k of ['title', 'owner']) if (typeof g?.[k] !== 'string' || !g[k].trim()) fails.push(`${id}: ${k} missing`);
  for (const k of ['blockingForProduction', 'signedOff']) if (typeof g?.[k] !== 'boolean') fails.push(`${id}: ${k} must be true or false`);

  const src = g?.source;
  if (!src || typeof src.file !== 'string' || typeof src.quote !== 'string' || src.quote.trim().length < 12) {
    fails.push(`${id}: source {file, quote} missing (quote at least 12 characters)`);
  } else {
    const p = path.join(ROOT, src.file);
    const rel = path.relative(ROOT, p).replace(/\\/g, '/');
    if (rel.startsWith('..') || !fs.existsSync(p)) fails.push(`${id}: source file does not exist: ${src.file}`);
    else if (!SOURCE_OK(rel) || MANIFESTS.has(p) || p === FILE) fails.push(`${id}: source must be a project document (CLAUDE.md, docs/, operator/), not ${src.file}`);
    else if (!norm(fs.readFileSync(p, 'utf8')).includes(norm(src.quote))) fails.push(`${id}: quote not found in ${src.file} — a gate must cite what its source actually says`);
  }

  if (g?.signedOff === true) {
    const s = g.signoff;
    if (!s || typeof s.by !== 'string' || !s.by.trim()) fails.push(`${id}: signed off with no signoff.by (only a named person signs)`);
    if (!s || typeof s.on !== 'string' || !realDay(s.on) || s.on > today) fails.push(`${id}: signoff.on must be a real YYYY-MM-DD date, not in the future`);
    const ev = s && typeof s.evidence === 'string' ? path.resolve(ROOT, s.evidence) : null;
    if (!ev || !fs.existsSync(ev) || !fs.statSync(ev).isFile()) fails.push(`${id}: signoff.evidence must name a file that exists`);
    else if (path.relative(ROOT, ev).startsWith('..') || path.isAbsolute(path.relative(ROOT, ev))) fails.push(`${id}: signoff.evidence must be inside the repository`);
    else if (MANIFESTS.has(ev) || ev === FILE) fails.push(`${id}: signoff.evidence cannot be the manifest itself`);
  } else if (g?.signoff != null) {
    fails.push(`${id}: carries a signoff but signedOff is not true`);
  }
}

// 4. the locked gate set: present, blocking, same source file, same title
const byId = new Map((gates ?? []).map((/** @type {any} */ g) => [g?.id, g]));
for (const [id, file, title] of LOCK) {
  const g = byId.get(id);
  if (!g) { fails.push(`${id}: locked gate missing from the manifest (the gate set is fixed in scripts/audit/prelaunch-gates.mjs LOCK)`); continue; }
  if (g.blockingForProduction !== true) fails.push(`${id}: locked gate must block production`);
  if (g.source?.file !== file) fails.push(`${id}: must cite its locked source ${file}, not ${g.source?.file}`);
  if (g.title !== title) fails.push(`${id}: title changed from the locked one — a title must say what its source says (edit LOCK in a reviewed change)`);
}

if (fails.length) { console.error('FAIL prelaunch-gates\n  ' + fails.join('\n  ')); process.exit(1); }

const open = gates.filter((/** @type {any} */ g) => g.blockingForProduction && g.signedOff !== true);
console.log(`prelaunch-gates: ${gates.length} gates, every one sourced; ${open.length} blocking gate(s) open.`);
if (production) {
  if (open.length) {
    console.error(`FAIL prelaunch-gates --production — launch BLOCKED, open: ${open.map((/** @type {any} */ g) => g.id).join(', ')}`);
    process.exit(1);
  }
  console.log('PASS prelaunch-gates --production — every blocking gate signed by a person.');
} else {
  console.log(`PASS prelaunch-gates — production would be ${open.length ? 'BLOCKED' : 'clear'} (npm run prelaunch:production).`);
}
