#!/usr/bin/env node
/**
 * gen-crisis-card.mjs — build the offline crisis card (Build Plan 1.1-equivalent,
 * ⟦NEEDS-SOURCE: awaiting Build Plan⟧; requirements restated in CLAUDE.md §2):
 *   src/lib/generated/crisis-card.html — ZERO JavaScript, inline CSS, ≤50 KB, tel:/wa.me links;
 *   served at /help by src/routes/help/+server.ts (no DB, no dependencies). SvelteKit's dev
 *   server will not serve static directory indexes, hence a route rather than static/help/.
 *   A pure-static copy is also written to static/help-card.html (belt and braces), and the same rows go into
 *   src/error.html, SvelteKit's last-resort error page (F-03).
 * Numbers and copy come ONLY from docs/extracted/ (never typed by hand); colours from
 * docs/extracted/tokens.json. Also emits src/lib/generated/crisis-lines.ts for the
 * in-app A8 screen so app and card can never drift apart.
 *
 * ⟦NEEDS-SOURCE: the "checked 4 September 2026" line is the mock-up's copy; the six
 * numbers remain UNVERIFIED until the §12.4 human re-dial. CHECKED_DATE below is the
 * single place to update after the re-dial.⟧
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadPalette } from './palette.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const mockupLines = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8'));
const gbvCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'gbv.v0.json'), 'utf8'));

// GBV row (operator Q1 = yes, 22 Sep). The number is COPIED PROGRAMMATICALLY from the
// Master Decision Record — never typed — and the name/24-hour/free facts from the project's
// own research note. It is rendered verification-pending (empty freshness ring + a plain
// line) and is on the §12.4 human re-dial list. If either source line disappears, fail loudly.
function gbvLine() {
  if (!gbvCfg.operatorDecisions.Q1_gbvLineOnCrisisCard) return null;
  const mdr = fs.readFileSync(path.join(ROOT, 'docs', 'converted', 'MCSA-Master-Decision-Record.md'), 'utf8');
  const m = mdr.match(/GBV (\d{4} \d{3} \d{3})/);
  if (!m) { console.error('FAIL: GBV number not found in the MDR — cannot render the approved row'); process.exit(1); }
  const loop3 = fs.readFileSync(path.join(ROOT, 'docs', 'ManCaveSA-Loop3-Existing-Solutions.md'), 'utf8');
  const named = /GBV COMMAND CENTRE/i.test(loop3) && loop3.includes(m[1]) && loop3.includes('24/7') && /toll-free/i.test(loop3);
  if (!named) { console.error('FAIL: research note no longer supports the GBV row name/hours/cost'); process.exit(1); }
  // `what` makes NO hours/cost claim: the operator verified the NUMBER at the Department of
  // Justice's page (18 Sep), not its hours or cost. L304: this is only the fallback; the words shown come from the
  // override file (`what`), like every other row's.
  return { name: 'GBV Command Centre', what: 'Violence at home.', number: m[1], href: 'tel:' + m[1].replace(/\s/g, ''), age: 1, pending: true };
}
const gbvRow = gbvLine();

// LABEL OVERRIDES (operator addendum CRISIS_LABEL v1). Corrections with provenance, applied
// to the mock-up's rows by href. Only `name` and `what` may change. Touching `number` or
// `href` FAILS generation: numbers are never changed by this path. The extracted file is not
// hand-edited — the mock-up really does carry the old label, and the extraction is faithful.
const OVERRIDES_PATH = process.env.CRISIS_OVERRIDES_PATH ?? path.join(ROOT, 'docs', 'extracted', 'overrides', 'crisis-lines.override.json');
const ALLOWED_FIELDS = new Set(['name', 'what']);
const allOverrides = fs.existsSync(OVERRIDES_PATH) ? JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf8')).overrides ?? [] : [];
// L132 (S-153; operator 8 Nov, decision 9: "Withdraw at once, tell me. Only on a recorded failed check by a person, never
// automatically; the other lines always stay; the card can never be empty."). A WITHDRAWAL removes one row; it never
// changes a number. Validated in full below before anything is written. Runbook: docs/runbooks/crisis-number-change.md.
const withdrawals = allOverrides.filter((o) => o.withdraw === true);
const overrides = allOverrides.filter((o) => o.withdraw !== true);
const labelOverrides = {};
const seenOverride = new Set();
const corrected = mockupLines.map((l) => ({ ...l }));
// after the talk lines, before Police / Ambulance. L304: built BEFORE the overrides, so an override can give the GBV row
// its "what" line too (it was written into this file before; now every row's words come through the override file).
const allLines = gbvRow ? [...corrected.slice(0, 4), gbvRow, ...corrected.slice(4)] : corrected;
for (const o of overrides) {
  if (!ALLOWED_FIELDS.has(o.field)) {
    console.error(`FAIL: crisis-line override touches "${o.field}" — only name/what may be overridden; numbers are never changed by this path`);
    process.exit(1);
  }
  // L304 (review, 10 Nov): the words go into the card as they are, so they may carry no markup and no number. A number
  // reaches the card only through the extracted file's own number field, never through words.
  if (typeof o.value !== 'string' || /[<>&]/.test(o.value) || /\d[\d\s-]{4,}/.test(o.value)) {
    console.error(`FAIL: crisis-line override for ${o.match?.href} ${o.field}: words only — no markup (<, >, &) and no number in the text`);
    process.exit(1);
  }
  const key = `${o.match?.href}|${o.field}`;
  if (seenOverride.has(key)) { console.error(`FAIL: two overrides for ${o.match?.href} ${o.field} — one wins silently; keep one`); process.exit(1); }
  seenOverride.add(key);
  for (const k of ['source', 'verifiedOn', 'verifiedBy']) {
    if (!o[k]) { console.error(`FAIL: crisis-line override for ${o.match?.href} has no ${k} — corrections must carry provenance`); process.exit(1); }
  }
  const target = allLines.find((l) => l.href === o.match?.href);
  if (!target) { console.error(`FAIL: crisis-line override matches no extracted line: ${o.match?.href}`); process.exit(1); }
  console.log(`override applied: ${o.match.href} ${o.field}: "${target[o.field]}" -> "${o.value}" (${o.source}, verified ${o.verifiedOn} by ${o.verifiedBy})`);
  target[o.field] = o.value;
  (labelOverrides[o.match.href] ??= {})[o.field] = o.value;
}

const withdrawnHrefs = [];
for (const w of withdrawals) {
  for (const k of ['failedCheckBy', 'failedCheckOn', 'source', 'reason']) {
    if (typeof w[k] !== 'string' || !w[k].trim()) { console.error(`FAIL: withdrawal of ${w.match?.href} has no ${k} — a row is withdrawn only on a recorded failed check by a person`); process.exit(1); }
  }
  const day = /^\d{4}-\d{2}-\d{2}$/.test(w.failedCheckOn) ? new Date(w.failedCheckOn + 'T00:00:00Z') : null;
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== w.failedCheckOn || day.getTime() > Date.now()) {
    console.error(`FAIL: withdrawal of ${w.match?.href}: failedCheckOn must be a real date (YYYY-MM-DD), not in the future`); process.exit(1);
  }
  if (!allLines.some((l) => l.href === w.match?.href)) { console.error(`FAIL: withdrawal matches no row on the card: ${w.match?.href}`); process.exit(1); }
  if (withdrawnHrefs.includes(w.match.href)) { console.error(`FAIL: the same row is withdrawn twice: ${w.match.href}`); process.exit(1); }
  withdrawnHrefs.push(w.match.href);
}
const lines = allLines.filter((l) => !withdrawnHrefs.includes(l.href));
if (!lines.length) { console.error('FAIL: every row would be withdrawn — the card can never be empty (operator, 8 Nov)'); process.exit(1); }
// the service worker's last-resort text lists only phone (tel:) rows: at least one must remain, or that surface is empty
if (!lines.some((l) => l.href.startsWith('tel:'))) { console.error('FAIL: no phone number would remain — the card can never be empty of numbers (the offline text lists phone rows only)'); process.exit(1); }
for (const w of withdrawals) {
  const l = allLines.find((x) => x.href === w.match.href);
  console.log(`WITHDRAWN: "${l.name}" — failed check by ${w.failedCheckBy} on ${w.failedCheckOn} (${w.source}). Tell the operator today; the other ${lines.length} row(s) stand.`);
}
const tokens = loadPalette(); // tokens.json ⊕ overrides (tools/palette.mjs)
const lang = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'lang.json'), 'utf8'));
// Five languages (operator language addendum v1.3, G3). Words come from tools/gen-i18n.mjs's
// output only (mock-up + supplied files). A language with no supplied `help` string is simply
// absent from the line — never approximated. Unreviewed words carry the marker + a footnote.
const i18n = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lib', 'generated', 'i18n.data.json'), 'utf8'));
const altHelp = i18n.locales.filter((l) => l.id !== 'EN' && i18n.strings[l.id]?.help).map((l) => ({ ...i18n.strings[l.id].help, bcp47: l.bcp47 }));
const anyUnreviewed = altHelp.some((s) => s.review !== 'REVIEWED');

const { INK, MUTED, LINE, PAPER, WASH } = tokens.palette;
const CHECKED_DATE = '4 September 2026'; // mock-up copy — update ONLY after the human re-dial (§12.4)

// freshness ring, as in the mock-up: dash = (1-age)*44 of a 44-circumference circle
const ring = (age) => {
  const dash = ((1 - age) * 44).toFixed(1);
  return `<svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="${WASH}" stroke-width="2"/><circle cx="8" cy="8" r="7" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="${dash} 44" stroke-linecap="round" transform="rotate(-90 8 8)"/></svg>`;
};

const row = (l) => `
    <a class="line" href="${l.href}">
      <span class="ring">${ring(l.age)}</span>
      <span class="txt">
        <span class="name">${l.name}</span>
        <span class="what">${l.what}${l.pending ? ' <em class="pending">Not yet checked by phone.</em>' : ''}</span>
      </span>
      <span class="num">${l.number}</span>
    </a>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Talk to someone now</title>
<style>
  /* colours generated from docs/extracted/tokens.json — flat, no shadows/gradients */
  html{background:${PAPER}}
  body{margin:0;padding:20px 16px 40px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;color:${INK};max-width:480px;margin-inline:auto}
  h1{font-size:26px;line-height:1.15;margin:8px 0 4px;letter-spacing:-.3px}
  .alt{margin:0 0 18px;color:${MUTED};font-size:14px}
  .line{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid ${WASH};border-radius:14px;padding:16px 14px;margin:10px 0;text-decoration:none;color:${INK};min-height:48px}
  .ring{flex:0 0 auto;display:flex}
  .txt{flex:1 1 auto;display:flex;flex-direction:column;gap:2px;min-width:0}
  .name{font-weight:650;font-size:15px}
  .what{color:${MUTED};font-size:13px}
  .pending{font-style:normal;color:${LINE};display:block}
  .num{flex:0 0 auto;font-weight:700;font-size:16px;white-space:nowrap}
  .note{margin-top:20px;color:${LINE};font-size:12.5px;line-height:1.5;border-top:1px solid ${WASH};padding-top:14px}
</style>
</head>
<body>
<main>
  <h1>${lang.EN.help}</h1>
  <p class="alt">${altHelp.map((s) => (s.bcp47 ? `<span lang="${s.bcp47}">${s.display}</span>` : s.display)).join(' · ')}</p>
${lines.map(row).join('\n')}
  <p class="note">Numbers checked ${CHECKED_DATE}. The ring beside each one empties as that check ages. This page works without an account, without data and without signal.${anyUnreviewed ? ' ' + i18n.unreviewedMark + ' ' + i18n.unreviewedFootnote : ''}</p>
</main>
</body>
</html>
`;

// F-03 (crisis review, 19 Dec): SvelteKit's last-resort page. When the root layout itself fails, +error.svelte cannot
// render and SvelteKit serves src/error.html. It carries the SAME rows as the card, generated here, never typed. Zero
// JavaScript; %sveltekit.status% is the only placeholder (the error message is left out: it can carry internal detail).
const errorHtml = `<!doctype html>
<!-- GENERATED by tools/gen-crisis-card.mjs from docs/extracted/crisis-lines.json — do not edit. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Something went wrong</title>
<style>
  html{background:${PAPER}}
  body{margin:0;padding:20px 16px 40px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;color:${INK};max-width:480px;margin-inline:auto}
  h1{font-size:22px;line-height:1.2;margin:8px 0 4px}
  h2{font-size:20px;margin:22px 0 4px}
  p{margin:0 0 12px;color:${MUTED};font-size:14px}
  .home{color:${INK};min-height:48px;display:inline-flex;align-items:center}
  .line{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid ${WASH};border-radius:14px;padding:16px 14px;margin:10px 0;text-decoration:none;color:${INK};min-height:48px}
  .txt{flex:1 1 auto;display:flex;flex-direction:column;gap:2px;min-width:0}
  .name{font-weight:650;font-size:15px}
  .what{color:${MUTED};font-size:13px}
  .num{flex:0 0 auto;font-weight:700;font-size:16px;white-space:nowrap}
</style>
</head>
<body>
<main>
  <h1>Something went wrong (%sveltekit.status%).</h1>
  <a class="home" href="/">Back to the start</a>
  <h2>${lang.EN.help}</h2>
${lines.map((l) => `  <a class="line" href="${l.href}"><span class="txt"><span class="name">${l.name}</span><span class="what">${l.what}</span></span><span class="num">${l.number}</span></a>`).join('\n')}
</main>
</body>
</html>
`;
if (Buffer.byteLength(errorHtml) > 50 * 1024 || /<script/i.test(errorHtml)) { console.error('FAIL: src/error.html must be under 50 KB with no <script>'); process.exit(1); }
// L132 (review): every check runs BEFORE anything is written, so a refused card leaves the old one in place
if (Buffer.byteLength(html) > 50 * 1024) { console.error(`FAIL: crisis card is ${Buffer.byteLength(html)} bytes (> 50 KB budget)`); process.exit(1); }
if (/<script/i.test(html)) { console.error('FAIL: crisis card contains a <script> tag'); process.exit(1); }
// CRISIS_OUT_DIR: tests write into a temporary directory so the real card is never touched
const OUT = process.env.CRISIS_OUT_DIR ?? ROOT;
const genDir = path.join(OUT, 'src', 'lib', 'generated');
fs.mkdirSync(genDir, { recursive: true });
fs.writeFileSync(path.join(genDir, 'crisis-card.html'), html);
fs.mkdirSync(path.join(OUT, 'static'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'static', 'help-card.html'), html);
fs.writeFileSync(path.join(OUT, 'src', 'error.html'), errorHtml);

const ts = `// GENERATED by tools/gen-crisis-card.mjs from docs/extracted/crisis-lines.json — do not edit.
// Numbers are UNVERIFIED until the §12.4 human re-dial.
export const crisisLines = ${JSON.stringify(lines, null, 2)} as const;
/** Rows beyond the mock-up's six, approved by the operator; merged into the in-app A8 by wire.js. */
export const extraCrisisLines = ${JSON.stringify(gbvRow && !withdrawnHrefs.includes(gbvRow.href) ? [{ ...gbvRow, insertAt: 4 }] : [], null, 2)} as const;
/** L132: rows withdrawn after a recorded failed check (S-153) — removed from the card AND the in-app A8 screen. */
export const withdrawnLines: readonly string[] = ${JSON.stringify(withdrawnHrefs)};
/** Provenance-carrying label corrections (href -> fields), so the in-app A8 screen shows the SAME words as the card. */
export const labelOverrides: Record<string, { name?: string; what?: string }> = ${JSON.stringify(labelOverrides, null, 2)};
export const crisisCheckedDate = ${JSON.stringify(CHECKED_DATE)};
`;
fs.mkdirSync(genDir, { recursive: true });
fs.writeFileSync(path.join(genDir, 'crisis-lines.ts'), ts);

// language tables for the app (isiXhosa/isiZulu are ⟦UNREVIEWED⟧ by native speakers — CLAUDE.md Appendix #6)
fs.writeFileSync(
  path.join(genDir, 'lang.ts'),
  `// GENERATED by tools/gen-crisis-card.mjs from docs/extracted/lang.json — do not edit.
// isiXhosa / isiZulu strings are UNREVIEWED by native speakers.
export const LANG = ${JSON.stringify(lang, null, 2)} as const;
export type LangId = keyof typeof LANG;
`
);

const bytes = Buffer.byteLength(html); // size and script were checked before any write (L132)
console.log(`OK: crisis card ${bytes} bytes (budget 51200), zero JS, ${lines.length} lines`);
