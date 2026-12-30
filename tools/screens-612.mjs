#!/usr/bin/env node
// Screens-612 tracker (operator, 12 Dec 2026: "set up the 612 tracker").
// Reads every entry of the screen list of record (handoff/docs/claude/MCSA_Screens_List_v1.md, 612 entries) and
// checks it against the repo mechanically. Dependency-free; deterministic; never edits the list.
//
// Each entry's status comes, in order of precedence, from:
//   1. config/screens-612.v0.json "entries[CODE]": a status a person set, with evidence (that wins);
//   2. the list's own disposition: REMOVED / MERGED → closed; tag [R] → roadmap (not in scope now);
//   3. the 40 mock-up screens' row in docs/plan/screen-inventory-2026-11-09.md (WORKS / PARTLY / DEMO ONLY);
//   4. a route entry (/signin …) → its src/routes folder exists or not;
//   5. otherwise a search for the code in src/ and tests/: named in both → "code+test", src only → "code only",
//      nowhere → "not found".
// HONEST LIMIT: (5) is a text search. A code named in a comment is not proof the screen works, and a screen built
// without naming its code reads as "not found". Promote a row to "works" only in the config, with evidence.
//
// Usage: node tools/screens-612.mjs          → writes docs/plan/screens-612-tracker.md (+ .json), prints a summary
//        node tools/screens-612.mjs --check  → exits 1 if the written tracker is out of date

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIST = 'handoff/docs/claude/MCSA_Screens_List_v1.md';
const INVENTORY = 'docs/plan/screen-inventory-2026-11-09.md';
const CONFIG = 'config/screens-612.v0.json';
const OUT_MD = 'docs/plan/screens-612-tracker.md';
const OUT_JSON = 'docs/plan/screens-612-tracker.json';

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ---- 1. parse the list -------------------------------------------------------------------------------------
const listSrc = read(LIST).replace(/\r\n/g, '\n');
const entries = [];
let section = '';
for (const line of listSrc.split('\n')) {
  const sec = /^## (§\d+) · (.+)$/.exec(line);
  if (sec) { section = `${sec[1]} ${sec[2]}`; continue; }
  if (!line.startsWith('### ')) continue;
  // "### CODE · Name [T…] — disposition", where the tag may carry a note ("[D; gated]", "[B; today's mood layer D]")
  // and closed entries carry no tag ("### ON-04 · Choose your language — MERGED into ST-04").
  const m = /^### (\S+) · (.+?)(?: \[([BDPR])(?:[;,][^\]]*)?\])?(?: — (.+))?$/.exec(line);
  if (!m) { console.error(`screens-612: cannot read heading: ${line}`); process.exit(2); }
  entries.push({ code: m[1], name: m[2].trim(), tag: m[3] ?? '-', disposition: (m[4] ?? '').trim(), section });
}
if (entries.length !== 612) {
  console.error(`screens-612: expected 612 entries in ${LIST}, found ${entries.length}. The list or its format changed.`);
  process.exit(2);
}

// ---- 2. inventory of the 40 mock-up screens ----------------------------------------------------------------
const inv = new Map();
for (const line of read(INVENTORY).split(/\r?\n/)) {
  const m = /^\*\*([A-Z]\d+[a-z]?) [^*]*\*\* · [^·]+ · (WORKS|PARTLY|DEMO ONLY)/.exec(line);
  if (m && !inv.has(m[1])) inv.set(m[1], m[2]);
}

// ---- 3. config overrides -----------------------------------------------------------------------------------
let cfg = { entries: {} };
if (fs.existsSync(path.join(ROOT, CONFIG))) cfg = JSON.parse(read(CONFIG));
const ALLOWED = new Set(['works', 'partly', 'demo', 'stub', 'not-started', 'blocked', 'roadmap', 'closed']); // stub: tools/gemini/scaffold.mjs wrote a hidden skeleton; still to do
for (const [code, o] of Object.entries(cfg.entries ?? {})) {
  if (!entries.some((e) => e.code === code || `${e.code} · ${e.name}` === code)) { console.error(`screens-612: ${CONFIG} names ${code}, which is not in the list.`); process.exit(2); }
  if (!ALLOWED.has(o.status)) { console.error(`screens-612: ${CONFIG} ${code} has status "${o.status}"; allowed: ${[...ALLOWED].join(', ')}`); process.exit(2); }
  if (o.status === 'works' && !o.evidence) { console.error(`screens-612: ${CONFIG} ${code} is "works" with no evidence.`); process.exit(2); }
}

// ---- 4. text corpus of src/ and tests/ ---------------------------------------------------------------------
const EXT = /\.(svelte|ts|js|mjs|cjs|json|sql|css|html)$/;
function walk(dir, out = []) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const d of fs.readdirSync(abs, { withFileTypes: true })) {
    if (d.name === 'node_modules' || d.name.startsWith('.')) continue;
    const rel = path.posix.join(dir, d.name);
    if (d.isDirectory()) walk(rel, out);
    else if (EXT.test(d.name) && !rel.includes('/generated/')) out.push(rel);
  }
  return out;
}
const corpus = (dir) => walk(dir).map((f) => ({ f, s: read(f) }));
const SRC = corpus('src');
const TESTS = corpus('tests');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function filesNaming(code, files) {
  // A code must stand alone: not part of a longer code (N3 ≠ N33, A1 ≠ A12, MJ-1 ≠ MJ-12) or a word.
  const re = new RegExp(`(?<![A-Za-z0-9-])${esc(code)}(?![A-Za-z0-9])(?!-\\d)`);
  return files.filter(({ s }) => re.test(s)).map(({ f }) => f);
}
// Short single-letter codes (A1, N5, E2, D1, S1, L2) collide with ordinary text and CSS; for them only a
// code written next to a screen word counts.
const SHORT = /^[ANEDSL]\d+[a-z]?$/;
function filesNamingShort(code, files) {
  const re = new RegExp(`(?<![A-Za-z0-9-])${esc(code)}(?![A-Za-z0-9])[ \\t]*(?:[·:—\\-–(/]|screen|Screen|\\b[A-Z][a-z])`);
  return files.filter(({ s }) => re.test(s)).map(({ f }) => f);
}

// ---- 5. decide each entry ----------------------------------------------------------------------------------
const INV_MAP = { WORKS: 'works', PARTLY: 'partly', 'DEMO ONLY': 'demo' };
const rows = entries.map((e) => {
  const o = cfg.entries?.[`${e.code} · ${e.name}`] ?? cfg.entries?.[e.code]; // the list uses some codes twice (N106): those are named with their screen
  if (o) return { ...e, status: o.status, how: inv.has(e.code) ? 'mock-up inventory, set by hand' : 'set by hand', evidence: o.evidence ?? '', note: o.note ?? '' };
  if (/^(REMOVED|MERGED)/.test(e.disposition)) return { ...e, status: 'closed', how: 'list disposition', evidence: e.disposition, note: '' };
  if (e.tag === 'R') return { ...e, status: 'roadmap', how: 'list tag [R]', evidence: '', note: '' };
  if (inv.has(e.code)) return { ...e, status: INV_MAP[inv.get(e.code)], how: 'mock-up inventory', evidence: INVENTORY, note: '' };
  if (e.tag === 'B' && !e.code.startsWith('/') && !e.code.startsWith('+')) {
    const find0 = SHORT.test(e.code) ? filesNamingShort : filesNaming;
    const hit = [...find0(e.code, SRC).slice(0, 1), ...find0(e.code, TESTS).slice(0, 1)].join(', ');
    return { ...e, status: 'listed-built', how: 'list tag [B] (1 Nov)', evidence: hit, note: '' };
  }
  if (e.code.startsWith('/') || e.code.startsWith('+')) {
    const dir = e.code === '+error' ? 'src/routes' : path.posix.join('src/routes', e.code);
    const page = e.code === '+error' ? 'src/routes/+error.svelte' : path.posix.join(dir, '+page.svelte');
    const ok = fs.existsSync(path.join(ROOT, page)) || fs.existsSync(path.join(ROOT, dir, '+server.ts'));
    return { ...e, status: ok ? 'code-only' : 'not-found', how: 'route exists', evidence: ok ? page : '', note: '' };
  }
  const find = SHORT.test(e.code) ? filesNamingShort : filesNaming;
  const inSrc = find(e.code, SRC);
  const inTests = find(e.code, TESTS);
  const status = inSrc.length && inTests.length ? 'code+test' : inSrc.length ? 'code-only' : inTests.length ? 'test-only' : 'not-found';
  return { ...e, status, how: 'text search', evidence: [...inSrc.slice(0, 2), ...inTests.slice(0, 1)].join(', '), note: '' };
});

// ---- 6. write -----------------------------------------------------------------------------------------------
const ORDER = ['works', 'partly', 'demo', 'listed-built', 'code+test', 'code-only', 'test-only', 'not-found', 'stub', 'not-started', 'blocked', 'roadmap', 'closed'];
const LABEL = {
  works: 'works (checked)', 'listed-built': 'built per the list on 1 Nov (unchecked since)', partly: 'partly works', demo: 'demo only', 'code+test': 'named in code and tests (unchecked)',
  'code-only': 'named in code, no test (unchecked)', 'test-only': 'named in a test only', 'not-found': 'not found in code', stub: 'skeleton only: hidden, not built (still to do)',
  'not-started': 'not started (set by hand)', blocked: 'blocked on a decision', roadmap: 'roadmap, not in scope now', closed: 'removed or merged'
};
const count = (list) => Object.fromEntries(ORDER.map((k) => [k, list.filter((r) => r.status === k).length]));
const total = count(rows);
const sections = [...new Set(rows.map((r) => r.section))];
const cell = (s) => String(s).replace(/\|/g, '\\|');

let md = `# Screens-612 tracker (generated — do not edit; set statuses in ${CONFIG})\n\n`;
md += `Source: \`${LIST}\` (612 entries). Generator: \`tools/screens-612.mjs\`. Operator, 12 Dec 2026: "set up the 612 tracker".\n\n`;
md += `**Honest limit:** rows marked "unchecked" were found by a text search for the screen's code in \`src/\` and \`tests/\`. A code in a comment is not proof the screen works, and a screen built without naming its code shows as "not found". Only rows "works (checked)" have been checked by a person, a test or the mock-up inventory. To move a row, add it to \`${CONFIG}\` with evidence.\n\n`;
md += `## Totals\n\n| Status | Entries |\n|---|---|\n`;
for (const k of ORDER) if (total[k]) md += `| ${LABEL[k]} | ${total[k]} |\n`;
md += `| **all** | **${rows.length}** |\n\n## By journey\n\n| Journey | ${ORDER.filter((k) => total[k]).map((k) => LABEL[k]).join(' | ')} |\n|---|${ORDER.filter((k) => total[k]).map(() => '---').join('|')}|\n`;
for (const sct of sections) {
  const c = count(rows.filter((r) => r.section === sct));
  md += `| ${cell(sct)} | ${ORDER.filter((k) => total[k]).map((k) => c[k]).join(' | ')} |\n`;
}
for (const sct of sections) {
  md += `\n## ${sct}\n\n| Code | Screen | List tag | Status | How decided | Evidence / note |\n|---|---|---|---|---|---|\n`;
  for (const r of rows.filter((x) => x.section === sct)) {
    md += `| ${cell(r.code)} | ${cell(r.name)} | [${r.tag}] ${cell(r.disposition)} | ${LABEL[r.status]} | ${r.how} | ${cell([r.evidence, r.note].filter(Boolean).join(' — '))} |\n`;
  }
}
const json = JSON.stringify({ source: LIST, totals: total, rows: rows.map(({ code, name, tag, disposition, section: s, status, how, evidence, note }) => ({ code, name, tag, disposition, section: s, status, how, evidence, note })) }, null, 2) + '\n';

if (process.argv.includes('--check')) {
  const stale = !fs.existsSync(path.join(ROOT, OUT_MD)) || read(OUT_MD) !== md || read(OUT_JSON) !== json;
  if (stale) { console.error('screens-612: tracker is out of date. Run: node tools/screens-612.mjs'); process.exit(1); }
  console.log('screens-612: tracker up to date');
} else {
  fs.writeFileSync(path.join(ROOT, OUT_MD), md);
  fs.writeFileSync(path.join(ROOT, OUT_JSON), json);
  console.log(`screens-612: ${rows.length} entries →`, ORDER.filter((k) => total[k]).map((k) => `${k} ${total[k]}`).join(', '));
}
