#!/usr/bin/env node
/**
 * extract-mockup.mjs — deterministic extraction of the MCSA design mockup.
 *
 * Source: docs/MCSA_App_-_Offline.html (a self-extracting bundle; the line after
 * <script type="__bundler/template"> is a JSON-encoded HTML string holding the app).
 *
 * Emits docs/extracted/:
 *   screens/<CODE>-<slug>.html   one file per data-screen-label block (markup authority)
 *   tokens.json                  palette + mood colours
 *   crisis-lines.json            the `lines` array, verbatim
 *   lexicon.json                 the distress LEX array
 *   lang.json                    the LANG string tables
 *   screen-index.json            code→id→label mapping + prototype props
 *   seed-data.json               demo data that evaluates cleanly
 *   seed-raw/<name>.js           raw snippet for anything that does not
 *   extraction-report.json       counts + source hash (no timestamps: deterministic)
 *
 * CLAUDE.md ground rule 1: copy is extracted, never retyped. This script asserts
 * the invariants recorded at audit time and exits non-zero on any drift.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'docs', 'MCSA_App_-_Offline.html');
const OUT = path.join(ROOT, 'docs', 'extracted');

const fail = (msg) => { console.error(`EXTRACTION FAILED: ${msg}`); process.exit(1); };

// ---------- load template ----------
const raw = fs.readFileSync(SRC, 'utf8');
const srcSha256 = crypto.createHash('sha256').update(raw).digest('hex');
const lines = raw.split(/\r?\n/);
const tplTagIdx = lines.findIndex((l) => l.includes('<script type="__bundler/template">'));
if (tplTagIdx < 0) fail('no __bundler/template script tag found');
let template;
try { template = JSON.parse(lines[tplTagIdx + 1]); }
catch (e) { fail(`template line did not JSON.parse: ${e.message}`); }

// ---------- generic balanced-capture scanner (strings & comments aware) ----------
function captureBalanced(src, openIdx) {
  const open = src[openIdx];
  const close = { '{': '}', '[': ']', '(': ')' }[open];
  if (!close) throw new Error(`captureBalanced: '${open}' is not a bracket`);
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') {
      const q = c;
      i++;
      while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; }
      continue;
    }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return src.slice(openIdx, i + 1); }
  }
  throw new Error('captureBalanced: ran off the end');
}

// ---------- screens: every data-screen-label block, wrapped by its <sc-if> ----------
const screenBlocks = [];
{
  const labelRe = /data-screen-label="([^"]+)"/g;
  let m;
  while ((m = labelRe.exec(template)) !== null) {
    const label = m[1];
    const scStart = template.lastIndexOf('<sc-if', m.index);
    if (scStart < 0) fail(`no <sc-if> before label "${label}"`);
    // balance <sc-if ...> ... </sc-if>
    let depth = 0, i = scStart, end = -1;
    const tagRe = /<sc-if\b|<\/sc-if>/g;
    tagRe.lastIndex = scStart;
    let t;
    while ((t = tagRe.exec(template)) !== null) {
      if (t[0] === '<sc-if') depth++;
      else { depth--; if (depth === 0) { end = t.index + t[0].length; break; } }
    }
    if (end < 0) fail(`unbalanced <sc-if> for label "${label}"`);
    const html = template.slice(scStart, end);
    const [code, ...rest] = label.split(' ');
    const slug = rest.join(' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    screenBlocks.push({ code, label, slug, html, offset: scStart });
  }
}
if (screenBlocks.length !== 40) fail(`expected 40 data-screen-label blocks, found ${screenBlocks.length}`);

// ---------- logic script + data-props ----------
const dcIdx = template.lastIndexOf('<script type="text/x-dc"');
if (dcIdx < 0) fail('no text/x-dc logic script found');
const dcTagEnd = template.indexOf('>', dcIdx);
const dcOpenTag = template.slice(dcIdx, dcTagEnd + 1);
const logic = template.slice(dcTagEnd + 1, template.indexOf('</script>', dcTagEnd));

const unent = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let dataProps = null;
{
  const pm = dcOpenTag.match(/data-props="([^"]*)"/);
  if (pm) { try { dataProps = JSON.parse(unent(pm[1])); } catch { dataProps = { unparsed: unent(pm[1]) }; } }
}

// ---------- constant extraction from the logic script ----------
const SANDBOX_BASE = { R: (p) => p, A: (n) => `avatars/a${n}.png` };
function grabConstSnippet(name) {
  const m = logic.match(new RegExp(`const\\s+${name}\\s*=\\s*`));
  if (!m) return null;
  const at = m.index + m[0].length;
  const first = logic[at];
  if (first === '{' || first === '[' || first === '(') return captureBalanced(logic, at);
  return null;
}
function evalSnippet(snippet, extra = {}) {
  return vm.runInNewContext(`(${snippet})`, { ...SANDBOX_BASE, ...extra }, { timeout: 2000 });
}
function tryConst(name, extra = {}) {
  const snip = grabConstSnippet(name);
  if (snip == null) return { ok: false, raw: null };
  try { return { ok: true, value: evalSnippet(snip, extra) }; }
  catch (e) { return { ok: false, raw: snip, err: e.message }; }
}

// palette: const INK='#2B1D14', MUTED=..., PAPER=...;
let palette = {};
{
  const stmt = logic.match(/const\s+INK\s*=[^;]+;/);
  if (!stmt) fail('palette const statement (INK…) not found');
  for (const pm of stmt[0].matchAll(/([A-Z]+)\s*=\s*'(#[0-9A-Fa-f]{3,8})'/g)) palette[pm[1]] = pm[2];
}
const moodsR = tryConst('MOODS');
if (!moodsR.ok) fail(`MOODS did not evaluate: ${moodsR.err ?? 'not found'}`);
const moods = moodsR.value;
const moodColours = Object.values(moods).map((v) => (typeof v === 'object' ? (v.c ?? v.color ?? v.hex ?? Object.values(v).find((x) => /^#/.test(String(x)))) : v)).filter(Boolean);
const totalColours = Object.keys(palette).length + moodColours.length;
if (totalColours !== 12) fail(`expected 12 token colours (7 palette + 5 mood), got ${Object.keys(palette).length} + ${moodColours.length}`);

const crisisR = tryConst('lines');
if (!crisisR.ok) fail(`crisis \`lines\` did not evaluate: ${crisisR.err ?? 'not found'}`);
const crisis = crisisR.value;
if (!Array.isArray(crisis) || crisis.length !== 6) fail(`expected 6 crisis lines, got ${Array.isArray(crisis) ? crisis.length : typeof crisis}`);
// cross-check hrefs against the audit-time extraction (two independent readings of the same file)
const expectHrefs = ['tel:0800567567', 'tel:0800456789', 'https://wa.me/27768822775', 'tel:0861322322', 'tel:10111', 'tel:10177'];
const gotHrefs = crisis.map((l) => l.href);
if (JSON.stringify([...gotHrefs].sort()) !== JSON.stringify([...expectHrefs].sort()))
  fail(`crisis hrefs drifted.\n  got:      ${gotHrefs.join(', ')}\n  expected: ${expectHrefs.join(', ')}`);

const lexR = tryConst('LEX');
if (!lexR.ok) fail(`LEX did not evaluate: ${lexR.err ?? 'not found'}`);
if (lexR.value.length !== 9) fail(`expected 9 lexicon phrases, got ${lexR.value.length}`);

const langR = tryConst('LANG');
if (!langR.ok) fail(`LANG did not evaluate: ${langR.err ?? 'not found'}`);
const lang = langR.value;
{
  const languages = Object.keys(lang);
  if (languages.length !== 3) fail(`expected 3 languages, got ${languages.length}`);
  for (const l of languages) if (Object.keys(lang[l]).length !== 5) fail(`language ${l} has ${Object.keys(lang[l]).length} keys, expected 5`);
}

const indexR = tryConst('INDEX');
const seedNames = ['PEOPLE', 'ROOMS', 'dmThreads', 'EXPERTS', 'TRACKS', 'roomMsgsBy', 'stickerCats', 'TABS_SCREENS'];
const seed = {}; const seedRaw = {};
const seedExtra = { M: moods, MOODS: moods };
for (const n of seedNames) {
  const r = tryConst(n, seedExtra);
  if (r.ok) seed[n] = r.value;
  else if (r.raw) seedRaw[n] = r.raw;
}
// state (holds seeded posts) — needs a `this` with empty props
{
  const m = logic.match(/state\s*=\s*\{/);
  if (m) {
    const snip = captureBalanced(logic, m.index + m[0].length - 1);
    try {
      seed.state = vm.runInNewContext(`(function(){ return (${snip}); }).call({ props: {} })`, { ...SANDBOX_BASE, ...seedExtra, ...seed, P: seed.PEOPLE }, { timeout: 2000 });
    } catch (e) { seedRaw.state = snip; }
  }
}

// ---------- write outputs ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'screens'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2) + '\n');

const indexRows = indexR.ok ? indexR.value : [];
const idByCode = new Map(indexRows.map((r) => [r[0], r[1]]));
const screenMeta = [];
for (const s of screenBlocks) {
  const file = `screens/${s.code}-${s.slug}.html`;
  fs.writeFileSync(path.join(OUT, file), s.html + '\n');
  screenMeta.push({ code: s.code, label: s.label, stateId: idByCode.get(s.code) ?? null, file, bytes: s.html.length });
}

writeJson('tokens.json', { palette, moods });
writeJson('crisis-lines.json', crisis);
writeJson('lexicon.json', lexR.value);
writeJson('lang.json', lang);
writeJson('screen-index.json', {
  panelIndex: indexRows,
  screens: screenMeta,
  prototypeProps: dataProps,
  note: 'A21 DM locked exists as markup but has no panel-index row: it is the dmUnlocked=false variant of A19.',
});
writeJson('seed-data.json', seed);
if (Object.keys(seedRaw).length) {
  fs.mkdirSync(path.join(OUT, 'seed-raw'), { recursive: true });
  for (const [n, snip] of Object.entries(seedRaw)) fs.writeFileSync(path.join(OUT, 'seed-raw', `${n}.js`), snip + '\n');
}
writeJson('extraction-report.json', {
  source: 'docs/MCSA_App_-_Offline.html',
  sourceSha256: srcSha256,
  counts: {
    screens: screenBlocks.length,
    panelIndexRows: indexRows.length,
    crisisLines: crisis.length,
    paletteColours: Object.keys(palette).length,
    moodColours: moodColours.length,
    lexiconPhrases: lexR.value.length,
    languages: Object.keys(lang).length,
    seedEvaluated: Object.keys(seed),
    seedRawOnly: Object.keys(seedRaw),
  },
});

console.log(`OK: 40 screens, 6 crisis lines, ${totalColours} token colours, 9 lexicon phrases, ${Object.keys(lang).length}x5 lang strings -> docs/extracted/`);
if (Object.keys(seedRaw).length) console.log(`note: raw-only (did not evaluate): ${Object.keys(seedRaw).join(', ')}`);
