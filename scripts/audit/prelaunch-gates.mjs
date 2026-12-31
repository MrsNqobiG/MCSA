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
 *   4. the list is complete (L1013): every gate in LOCK below is there, blocks production, and keeps its title and its
 *      source. The manifest says who has signed. What must be signed is changed here, where a reader sees it.
 * Default mode PASSES with gates open and prints how many would block production. With --production it FAILS
 * while any blocking gate is open (npm run prelaunch:production — for the operator before launch; never in CI's
 * audit:all, where it would always be red by design).
 * --file <path> checks another manifest (used by tests/unit/prelaunch-gates-audit.test.ts for seeded violations).
 * Static: it checks what it reads. It cannot tell whether a signature is genuine — a person can.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const args = process.argv.slice(2);
const production = args.includes('--production');
const fi = args.indexOf('--file');
const FILE = fi >= 0 ? path.resolve(args[fi + 1]) : path.join(ROOT, 'config', 'prelaunch-gates.v0.json');

const fails = [];
/** id, source file, title: read against config/prelaunch-gates.v0.json on 31 Dec 2026. */
const LOCK = [
  ['information-officer', 'docs/converted/MCSA_Data-Lifecycle.md', 'Information Officer named and registered with the Information Regulator'],
  ['s22-procedure', 'docs/converted/MCSA_Data-Lifecycle.md', 'POPIA s22 breach-notification procedure via the eServices portal'],
  ['operator-agreements', 'docs/converted/MCSA_Data-Lifecycle.md', 'Operator agreements with every processor (the host, at minimum)'],
  ['pia', 'docs/converted/MCSA_Data-Lifecycle.md', 'Personal Information Impact Assessment'],
  ['incident-runbook-rehearsed', 'docs/converted/MCSA_Data-Lifecycle.md', 'One-page incident runbook rehearsed (docs/runbooks/breach.md; tabletop in docs/runbooks/game-day.md)'],
  ['backup-restore-drill', 'docs/converted/MCSA_Data-Lifecycle.md', 'A backup restored at least once (then quarterly)'],
  ['crisis-number-redial', 'CLAUDE.md', 'Crisis numbers re-verified by a person: the five helplines dialled, police and ambulance checked against their official published source; each then marked verified with its source and date'],
  ['pentest', 'docs/submission/HONESTY_REPORT.md', 'Independent security audit and penetration test'],
  ['clinician-signoff', 'docs/submission/HONESTY_REPORT.md', 'A clinician\'s signature on every ⟦CLINICIAN-UNSIGNED⟧ config (lexicon, thresholds, check-in scale, crisis wording)'],
  ['retention-durations', 'CLAUDE.md', 'Retention durations for clinical, crisis, DM and recording data'],
  ['s72-cross-border', 'CLAUDE.md', 'POPIA s72 cross-border opinion for the chosen hosting region'],
  ['on-call-roster', 'docs/submission/HONESTY_REPORT.md', 'A real on-call roster (the demo roster is synthetic)'],
  ['gbv-review', 'docs/submission/HONESTY_REPORT.md', 'GBV-sector review of the GBV lexicon, routing copy and handling'],
  ['native-speaker-review', 'docs/submission/HONESTY_REPORT.md', 'Native-speaker review of every non-English string'],
  ['talkback-pass', 'docs/submission/HONESTY_REPORT.md', 'A TalkBack pass on the key flows, on a real phone'],
  ['regulatory-adviser', 'operator/OPERATOR_DECISIONS_2026-10-19.md', 'Regulatory adviser on pro trend-monitoring and condition programmes (MHRA flag; SAHPRA)'],
  ['hpcsa-rule-3-2', 'operator/OPERATOR_DECISIONS_2026-10-19.md', 'Lawyer check of pro cards and referrals against HPCSA Rule 3(2) (canvassing and touting)'],
  ['cpa-s35-man-power', 'operator/OPERATOR_DECISIONS_2026-10-19.md', 'Lawyer confirms whether Consumer Protection Act s35 applies to Man Power'],
  ['privacy-contact', 'operator/OPERATOR_DECISIONS_2026-10-19.md', 'A privacy email and notice page the operator controls, shown on the consent notice'],
  ['clinician-suicide-words', 'docs/quality/signoff/clinician-suicide-words.md', 'A clinician consult on the words about suicide and self-harm: a clinician reads the one list, live and proposed, changes it and signs it, and the live list is made to match']
];
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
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
    if (path.relative(ROOT, p).startsWith('..') || !fs.existsSync(p)) fails.push(`${id}: source file does not exist: ${src.file}`);
    else if (!norm(fs.readFileSync(p, 'utf8')).includes(norm(src.quote))) fails.push(`${id}: quote not found in ${src.file} — a gate must cite what its source actually says`);
  }

  if (g?.signedOff === true) {
    const s = g.signoff;
    if (!s || typeof s.by !== 'string' || !s.by.trim()) fails.push(`${id}: signed off with no signoff.by (only a named person signs)`);
    if (!s || typeof s.on !== 'string' || !isDay(s.on) || s.on > today) fails.push(`${id}: signoff.on must be a real day, YYYY-MM-DD, not in the future`);
    const proof = typeof s?.evidence === 'string' ? path.resolve(ROOT, s.evidence) : '';
    if (!proof.startsWith(ROOT + path.sep) || !fs.statSync(proof, { throwIfNoEntry: false })?.isFile() || /^prelaunch-gates.*\.json$/.test(path.basename(proof))) fails.push(`${id}: signoff.evidence must name a file in this repository that exists, and not this list itself`);
  } else if (g?.signoff != null) {
    fails.push(`${id}: carries a signoff but signedOff is not true`);
  }
}

for (const [id, file, title] of LOCK) {
  const g = (gates ?? []).find((/** @type {any} */ x) => x?.id === id);
  if (!g) { fails.push(`${id}: this gate is missing from the list`); continue; }
  if (g.blockingForProduction !== true) fails.push(`${id}: this gate must block production`);
  if (g.source?.file !== file) fails.push(`${id}: must cite ${file}, not ${g.source?.file}`);
  if (g.title !== title) fails.push(`${id}: its title says something else than the one agreed`);
}
for (const g of gates ?? []) if (typeof g?.id === 'string' && !LOCK.some(([id]) => id === g.id)) fails.push(`${g.id}: a new gate; add it to LOCK in scripts/audit/prelaunch-gates.mjs, so that it cannot go missing`);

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
