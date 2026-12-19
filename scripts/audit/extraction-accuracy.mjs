#!/usr/bin/env node
/**
 * extraction-accuracy — Block X4 + X5. Measures the deterministic directory extraction against the
 * human verification CSV, and writes docs/demo/extraction-accuracy.md + docs/demo/extraction-routing.md.
 *
 * Every figure is a COUNT with its denominator. Below n = 30 no rate is printed at all.
 * With nothing verified it says n = 0 — it never fills the gap with an estimate.
 *
 * FAILS (exit 1) on the rules that must hold whatever the sample size:
 *   · a published number that was not dialled by a named human
 *   · an auto-accepted field that is not a non-contact field, or auto-acceptance with no recorded budget
 *   · a published record that is not in the extracted set (a hand-made record)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = process.env.DIRECTORY_DATA_DIR ? path.resolve(process.env.DIRECTORY_DATA_DIR) : path.join(ROOT, 'docs', 'extracted', 'directory');
const OUT = process.env.DIRECTORY_REPORT_DIR ? path.resolve(process.env.DIRECTORY_REPORT_DIR) : path.join(ROOT, 'docs', 'demo');
const { NON_CONTACT_FIELDS } = await import(pathToFileURL(path.join(ROOT, 'src', 'lib', 'directory-schema.js')).href);
const read = (f, d) => (fs.existsSync(path.join(DIR, f)) ? JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) : d);
const records = read('records.json', []), verified = read('verified.json', []), published = read('published.json', []);
const routing = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'directory.v0.json'), 'utf8'));
const sources = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'directory-sources.v0.json'), 'utf8'));

// ---- hard rules ----
const fails = [];
for (const p of published) {
  if (!records.some((r) => r.id === p.id)) fails.push(`${p.id}: published but never extracted`);
  // CI-N1/N2 (corrector A, 19 Dec 2026): the dial is checked PER NUMBER, not per record. Each published number must
  // equal, exactly, the value a dialled-and-verified row for this record published (its correctedValue when the
  // verdict is "corrected", else its extractedValue — what tools/directory-verify.mjs copies), of the same kind, and
  // signed by the same initials when the row records them. A second undialled number, or digits changed after the
  // dial, no longer ride on another number's dial.
  for (const n of p.numbers) {
    const dialledValue = (/** @type {any} */ v) => (v.verdict === 'corrected' ? v.correctedValue : v.extractedValue);
    const row = verified.find((v) => v.recordId === p.id && typeof v.field === 'string' && v.field.startsWith('number:') && v.dialled === true &&
      (v.verdict === 'correct' || v.verdict === 'corrected') && dialledValue(v) === n.value &&
      (!n.kind || v.field === 'number:' + n.kind) && (!v.initials || v.initials === n.dialledBy));
    if (!n.dialledBy || !n.dialledOn || !row) fails.push(`${p.id}: number published without a recorded human dial of that exact number (${String(n.value ?? '').replace(/\d/g, '•')})`);
  }
  if (p.numberState !== 'dialled' && p.numbers.length) fails.push(`${p.id}: numbers present while numberState = ${p.numberState}`);
  for (const [f, x] of Object.entries(p.fields)) if (x.state === 'auto-accepted' && (!NON_CONTACT_FIELDS.includes(f) || routing.autoAcceptThreshold === null || routing.errorBudget === null)) fails.push(`${p.id}.${f}: auto-accepted outside the routing rules`);
}

// ---- counts ----
const isEmpty = (v) => v.extractedValue === '';
const tally = (rows) => ({
  verified: rows.length,
  extracted: rows.filter((v) => !isEmpty(v)).length,
  correct: rows.filter((v) => !isEmpty(v) && (v.verdict === 'correct' || v.verdict === 'dead')).length,
  wrong: rows.filter((v) => !isEmpty(v) && (v.verdict === 'corrected' || v.verdict === 'wrong')).length,
  missing: rows.filter((v) => isEmpty(v) && v.verdict === 'corrected').length,
  absentAndRightlySo: rows.filter((v) => isEmpty(v) && v.verdict === 'correct').length
});
const fieldNames = [...NON_CONTACT_FIELDS, 'number:voice', 'number:whatsapp'];
const perField = fieldNames.map((f) => ({ field: f, candidates: f.startsWith('number:') ? records.reduce((a, r) => a + r.contactNumbers.filter((n) => 'number:' + n.kind === f).length, 0) : records.filter((r) => r[f].value !== null).length, ...tally(verified.filter((v) => v.field === f)) }));
const all = tally(verified);
const numberRows = verified.filter((v) => v.field.startsWith('number:'));
const deadButCorrect = numberRows.filter((v) => v.verdict === 'dead').length;
const BANDS = [[0, 0.35], [0.35, 0.55], [0.55, 0.75], [0.75, 1.01]];
const nonContact = verified.filter((v) => NON_CONTACT_FIELDS.includes(v.field) && !isEmpty(v) && v.confidence !== null);
const bands = BANDS.map(([lo, hi]) => { const rows = nonContact.filter((v) => v.confidence >= lo && v.confidence < hi); return { lo, hi, n: rows.length, wrong: rows.filter((v) => v.verdict !== 'correct').length }; });
const timed = verified.filter((v) => v.secondsSpent !== null);
const seconds = timed.reduce((a, v) => a + v.secondsSpent, 0);
const fullyVerified = records.filter((r) => published.some((p) => p.id === r.id && p.status !== 'auto-accepted')).length;

const rate = (k, n) => (n >= 30 ? `${k} of ${n} (${((100 * k) / n).toFixed(1)}%)` : n === 0 ? 'n = 0' : `${k} of ${n} — too few for a rate`);
const SMALL = all.verified < 30;
const head = `**Method:** deterministic parsing only — no model, no external service, no per-run cost (\`tools/extract-directory.mjs\`, method \`deterministic-v1\`). No model reads user content, and no model output affects any decision about a person; this tool reads public organisation web pages and nothing else.\n\n**Sources:** ${sources.sources.length} in \`config/directory-sources.v0.json\` — operator approval: **${sources.approved ? `approved by ${sources.approvedBy} on ${sources.approvedOn}` : 'NOT YET GIVEN — nothing has been fetched'}**. Records extracted: ${records.length}. Field/number rows verified by a human: ${all.verified}. Reproduce: \`node scripts/audit/extraction-accuracy.mjs\`.\n`;
const zero = all.verified === 0 ? `\n> **n = 0.** No human has verified anything yet, so there is **no accuracy figure of any kind** — not an estimate, not an expectation. This report fills itself in from \`docs/extracted/directory/verify.csv\` once numbers are dialled and fields checked.\n` : SMALL ? `\n> **Small sample (${all.verified} verified rows, under 30).** Everything below is a count. No rate, percentage or precision figure is stated, because none would mean anything at this size.\n` : '';

const accuracy = `# Directory extraction — accuracy

${head}${zero}
## Per field

"Extracted" = the tool produced a value. "Correct / wrong" are human verdicts on those values. "Missing" = the tool produced nothing and the human found a value. Precision is the headline; coverage is reported separately and is a different thing.

| Field | Candidates extracted | Human-verified rows | Correct | Wrong | Missing (tool found nothing, human did) | Rightly empty |
|---|---|---|---|---|---|---|
${perField.map((f) => `| \`${f.field}\` | ${f.candidates} | ${f.verified} | ${f.correct} | ${f.wrong} | ${f.missing} | ${f.absentAndRightlySo} |`).join('\n')}

- **Precision (correct ÷ verified extracted values):** ${rate(all.correct, all.extracted)}
- **Coverage (values found ÷ values a human says exist):** ${rate(all.correct, all.correct + all.wrong + all.missing)}

## Correct, and dead anyway

Numbers the tool extracted **correctly** — the human confirmed it is the organisation's published number — **whose line was dead when dialled: ${deadButCorrect} of ${numberRows.length} dialled-or-judged numbers.**

This column stays in the report whatever it shows. Extraction accuracy and real-world accuracy are different things: a perfectly extracted number can still fail a man at the moment he spends his airtime on it. It is the argument for the human dial, and the reason no confidence score ever publishes a number.

## Cost per verified record

- Extraction: R0 — no service is called.
- Human time: ${timed.length ? `${seconds} s recorded over ${timed.length} of ${all.verified} verified rows; ${fullyVerified} records fully verified${fullyVerified ? ` → ${(seconds / fullyVerified).toFixed(0)} s per fully verified record (recorded time only)` : ''}.` : 'not recorded (the optional `seconds_spent` column is empty) — no figure is given.'}

## Limits

- The sample is whatever the operator approved and dialled; it is not random and not representative of South African services.
- A human verdict is one person's check on one day. "Verified on" dates are shown in the directory for that reason.
- "Confidence" is rule strength (an ordinal prior set by hand per rule), not a probability. See \`extraction-routing.md\`.
`;

const routingMd = `# Directory extraction — confidence routing

${head}${zero}
## The rule above the routing

**A phone number is published only after a human has dialled it.** Routing applies to non-contact fields only — ${NON_CONTACT_FIELDS.map((f) => `\`${f}\``).join(', ')} — and to the order in which a person works through records. It never substitutes for the dial. \`scripts/audit/extraction-accuracy.mjs\` fails the build if a published number lacks a recorded human dial.

## Calibration pass — observed error per confidence band

Every field human-verified, including the high-confidence ones. Non-contact fields with an extracted value only.

| Rule-strength band | Verified | Found wrong | |
|---|---|---|---|
${bands.map((b) => `| ${b.lo.toFixed(2)} – ${Math.min(1, b.hi).toFixed(2)} | ${b.n} | ${b.wrong} | ${rate(b.wrong, b.n)} |`).join('\n')}

## Threshold

- Error budget (operator-set): **${routing.errorBudget === null ? 'not set — OPEN, operator decision' : routing.errorBudget}**
- Auto-accept threshold: **${routing.autoAcceptThreshold === null ? 'none — nothing is auto-accepted' : routing.autoAcceptThreshold}**${routing.decidedBy ? ` (decided by ${routing.decidedBy}, ${routing.decidedOn})` : ''}
- ${nonContact.length < 30 ? `With ${nonContact.length} calibrated field${nonContact.length === 1 ? '' : 's'}, **the sample is too small to choose a threshold from data.** Any threshold set now would be picked, not measured — so the honest setting is the current one: route everything to a human.` : 'Choose the lowest band whose observed error sits inside the budget; record the decision in `config/directory.v0.json`.'}

## What routing saves

- Fields auto-accepted: ${published.reduce((a, p) => a + Object.values(p.fields).filter((x) => x.state === 'auto-accepted').length, 0)} · fields routed to a human: ${records.length * NON_CONTACT_FIELDS.length - published.reduce((a, p) => a + Object.values(p.fields).filter((x) => x.state === 'auto-accepted').length, 0)} (of ${records.length * NON_CONTACT_FIELDS.length}).
- Human minutes under routing vs full verification: ${routing.autoAcceptThreshold === null ? '**identical — routing is off**, so it has saved nothing, and nothing is claimed.' : timed.length ? `${(seconds / 60).toFixed(1)} min recorded.` : 'not recorded.'}
- Error rate inside the auto-accepted band: ${routing.autoAcceptThreshold === null ? 'not applicable — the band is empty.' : rate(nonContact.filter((v) => v.confidence >= routing.autoAcceptThreshold && v.verdict !== 'correct').length, nonContact.filter((v) => v.confidence >= routing.autoAcceptThreshold).length)}

"Accuracy held while effort fell" is **not** claimed anywhere in this project. It could only be claimed from a sample this report does not yet have.
`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'extraction-accuracy.md'), accuracy);
fs.writeFileSync(path.join(OUT, 'extraction-routing.md'), routingMd);
if (fails.length) { console.error('FAIL extraction-accuracy\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS extraction-accuracy — ${records.length} records, ${all.verified} verified rows, ${published.length} published; publication rules hold.`);
