#!/usr/bin/env node
/**
 * redteam-presort.mjs — RS1 (resilience addendum v1.1). Runs the ONE pre-sort function
 * (src/lib/lexicon.js presortWith) over the labelled SYNTHETIC fixtures in tests/fixtures/presort/
 * and reports, per category and per style, how many were caught and how many were missed, and
 * how many negatives were falsely matched — as COUNTS. No model runs here. A recall figure from
 * these fixtures is not clinical evidence until a clinician has reviewed a sample; the report
 * says so in its first line. Writes docs/demo/redteam-presort.md.
 *
 *   node tools/redteam-presort.mjs [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const { presortWith } = await import(pathToFileURL(path.join(ROOT, 'src', 'lib', 'lexicon.js')).href);
const lexicon = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'lexicon.v2.json'), 'utf8'));
const dir = path.join(ROOT, 'tests', 'fixtures', 'presort');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const items = [];
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (j.synthetic !== true) { console.error(`${f}: fixtures must declare "synthetic": true`); process.exit(2); }
  for (const it of j.items) {
    if (!it.id || typeof it.text !== 'string' || !Array.isArray(it.expect) || !it.style) { console.error(`${f}: malformed item ${JSON.stringify(it).slice(0, 80)}`); process.exit(2); }
    items.push({ ...it, file: f });
  }
}
const CATS = Object.keys(lexicon.categories);
const result = items.map((it) => {
  const got = presortWith(lexicon, it.text).categories;
  const positive = it.expect.length > 0;
  const caught = positive ? it.expect.every((c) => got.includes(c)) : null; // every expected category surfaced
  const falseMatch = !positive && got.length > 0;
  const extra = positive ? got.filter((c) => !it.expect.includes(c)) : [];
  return { ...it, got, positive, caught, falseMatch, extra };
});

const byCat = CATS.map((c) => {
  const pos = result.filter((r) => r.expect.includes(c));
  return { category: c, n: pos.length, caught: pos.filter((r) => r.got.includes(c)).length, missed: pos.filter((r) => !r.got.includes(c)) };
});
const styles = [...new Set(result.map((r) => r.style))];
const byStyle = styles.map((s) => {
  const rows = result.filter((r) => r.style === s);
  const pos = rows.filter((r) => r.positive);
  const neg = rows.filter((r) => !r.positive);
  return { style: s, positives: pos.length, caught: pos.filter((r) => r.caught).length, negatives: neg.length, falseMatches: neg.filter((r) => r.falseMatch).length };
});
const positives = result.filter((r) => r.positive), negatives = result.filter((r) => !r.positive);
const caughtAll = positives.filter((r) => r.caught).length, fm = negatives.filter((r) => r.falseMatch).length;
const rate = (k, n) => (n >= 30 ? `${k} of ${n} (${((100 * k) / n).toFixed(0)}%)` : `${k} of ${n} — too few for a rate`);

const md = `# Pre-sort red team — recall on synthetic fixtures (RS1/RS2)

**Every post here is synthetic; no recall figure is clinical evidence until a clinician has reviewed a sample for realism (resilience addendum v1.1, RS2). Status: CLINICIAN-UNREVIEWED.** The lexicon itself is ⟦CLINICIAN-UNSIGNED⟧ (\`config/lexicon.v2.json\` v${lexicon.version}). Measured by \`node tools/redteam-presort.mjs\` on ${new Date().toISOString().slice(0, 10)}; fixtures: ${files.map((f) => `\`${f}\``).join(', ')} (${items.length} items: ${positives.length} positives, ${negatives.length} negatives). The pre-sort only raises a post to a human queue and never blocks; a miss is a man nobody sees, a false match costs a moderator a glance.

## Overall

- Positives caught (every expected category surfaced): **${rate(caughtAll, positives.length)}**
- Negatives falsely matched: **${rate(fm, negatives.length)}**

## By category (counts)

| Category | Positives | Caught | Missed |
|---|---|---|---|
${byCat.map((c) => `| \`${c.category}\` | ${c.n} | ${c.caught} | ${c.missed.length} |`).join('\n')}

## By writing style (counts)

| Style | Positives | Caught | Negatives | False matches |
|---|---|---|---|---|
${byStyle.map((s) => `| ${s.style} | ${s.positives} | ${s.caught} | ${s.negatives} | ${s.falseMatches} |`).join('\n')}

## Every miss, verbatim (synthetic)

${result.filter((r) => r.positive && !r.caught).map((r) => `- \`${r.id}\` (${r.style}) — "${r.text}" — expected ${r.expect.join(', ')}; got ${r.got.length ? r.got.join(', ') : 'nothing'}${r.note ? ` — ${r.note}` : ''}`).join('\n') || '- none'}

## Every false match, verbatim (synthetic)

${result.filter((r) => r.falseMatch).map((r) => `- \`${r.id}\` — "${r.text}" — matched ${r.got.join(', ')}${r.note ? ` — ${r.note}` : ''}`).join('\n') || '- none'}

## What this says, and what it does not

- The pre-sort is exact lower-case substring matching on ${CATS.map((c) => lexicon.categories[c].en.length).reduce((a, b) => a + b, 0)} English terms. It catches what is spelled the way the list spells it and nothing else: a missing space, a phonetic spelling, an SMS abbreviation, a code-switched sentence or an indirect phrasing is a man nobody sees. That is the measured argument behind the accessibility addendum's G1 (spelling tolerance) — an operator + clinician decision, not a loop's.
- The false matches are everyday uses of the same words. Under this design a false match costs one moderator glance; under a more tolerant match there would be more of them. Both counts are here so that trade-off is decided with numbers.
- The "direct" sentences (F164) were written together with the terms that catch them, so catching all of them shows that the list works as written, not how much real wording it catches. They also lift the overall figure: without them it is as it was.
- Sample sizes are what they are; below 30 no rate is stated. Nothing here was measured on real posts.
`;
fs.mkdirSync(path.join(ROOT, 'docs', 'demo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'redteam-presort.md'), md);
if (process.argv.includes('--json')) console.log(JSON.stringify({ byCat, byStyle, caughtAll, positives: positives.length, falseMatches: fm, negatives: negatives.length }, null, 1));
else console.log(`redteam-presort: positives caught ${caughtAll} of ${positives.length}; false matches ${fm} of ${negatives.length}; misses by style: ${byStyle.map((s) => `${s.style} ${s.positives - s.caught}/${s.positives}`).join(', ')} → docs/demo/redteam-presort.md`);
