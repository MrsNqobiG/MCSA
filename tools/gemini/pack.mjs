#!/usr/bin/env node
// Gemini text-only workflow, part 1: PACK (operator, 12 Dec 2026). Gemini runs in a browser tab that opens neither
// zips nor GitHub, only .txt and .md files, so everything travels as plain text.
//
//   node tools/gemini/pack.mjs [--out <dir>] [--batch NN]
//
// It writes to <dir> (default ../../gemini-handback/out, i.e. MCSA-v2/gemini-handback/out):
//   00-READ-FIRST.md        the standing rules and the reply format; upload it to every new Gemini chat
//   code-N-*.txt            the code as it stands on this checkout, cut into parts of ≤ 1.8 MB
//   notes.md                the operator decisions, handover and screen trackers Gemini needs
//   batch-NN.md             the batch to build next (--batch picks one; default: the first not done)
// Each file in a .txt part starts with a line "===== FILE: <path> =====". Read-only on the repo.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('--out', path.join(ROOT, '..', '..', '..', 'gemini-handback', 'out')));
const PART_MAX = 1_800_000;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const tracked = (...dirs) => execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard', '--', ...dirs], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);

const TEXT = /\.(svelte|ts|js|mjs|cjs|json|sql|css|html|md|txt|yml|yaml|svg|webmanifest)$/i;
const SKIP = [/^src\/lib\/generated\//, /package-lock\.json$/, /\.min\./, /^docs\/extracted\/screens\//];

function bundle(name, files) {
  const parts = []; let cur = '';
  for (const f of files) {
    if (!TEXT.test(f) || SKIP.some((r) => r.test(f))) continue;
    const body = `===== FILE: ${f} =====\n${read(f).replace(/\r\n/g, '\n')}\n===== END FILE =====\n`;
    if (cur && cur.length + body.length > PART_MAX) { parts.push(cur); cur = ''; }
    cur += body;
  }
  if (cur) parts.push(cur);
  return parts.map((text, i) => [`${name}${parts.length > 1 ? `-${String.fromCharCode(97 + i)}` : ''}.txt`, text]);
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(code-|batch-|notes|00-|ALL-|MASTER-)/.test(f)) fs.rmSync(path.join(OUT, f));

// ---- code parts ---------------------------------------------------------------------------------------------
const ROOTFILES = ['CLAUDE.md', 'SECURITY.md', 'package.json', 'svelte.config.js', 'vite.config.ts', 'tsconfig.json', 'playwright.config.ts'];
const written = [];
for (const [name, files] of [
  ['code-1-app', [...ROOTFILES, ...tracked('src', 'config', 'db', 'static', 'docs/extracted')]],
  ['code-2-tests', tracked('tests')],
  ['code-3-tools', tracked('tools', 'scripts')]
]) {
  for (const [fname, text] of bundle(name, files)) { fs.writeFileSync(path.join(OUT, fname), text); written.push([fname, text.length]); }
}

// ---- notes --------------------------------------------------------------------------------------------------
const vault = (p) => { try { return execFileSync('git', ['show', `origin/kb/vault:${p}`], { cwd: ROOT, encoding: 'utf8' }); } catch { return `(could not read kb/vault:${p})\n`; } };
const notes = [
  ['kb/vault handoffs/NEXT-AGENT.md', vault('handoffs/NEXT-AGENT.md')],
  ['kb/vault status/operator-answers.md', vault('status/operator-answers.md')],
  ['operator/OPERATOR_DECISIONS_2026-10-19.md', read('operator/OPERATOR_DECISIONS_2026-10-19.md')],
  ['docs/plan/screens-612-tracker.md', read('docs/plan/screens-612-tracker.md')],
  ['docs/plan/screen-inventory-2026-11-09.md', read('docs/plan/screen-inventory-2026-11-09.md')],
  ['handoff/docs/claude/MCSA_Screens_U2_Components.md', read('handoff/docs/claude/MCSA_Screens_U2_Components.md')],
  ['handoff/docs/claude/MCSA_Screens_List_v1_Verdict.md', read('handoff/docs/claude/MCSA_Screens_List_v1_Verdict.md')]
].map(([p, s]) => `===== FILE: ${p} =====\n${s.replace(/\r\n/g, '\n')}\n`).join('');
fs.writeFileSync(path.join(OUT, 'notes.md'), notes); written.push(['notes.md', notes.length]);

// ---- read-first ---------------------------------------------------------------------------------------------
const first = read('tools/gemini/READ-FIRST.md');
fs.writeFileSync(path.join(OUT, '00-READ-FIRST.md'), first); written.push(['00-READ-FIRST.md', first.length]);

// ---- the batches ---------------------------------------------------------------------------------------------
// Default (operator, 12 Dec: "a single prompt that prompts all of the batches"): ALL-BATCHES.md holds every batch
// in order, and MASTER-PROMPT.md is the one prompt that walks Gemini through them. --batch NN writes one batch only.
const plan = JSON.parse(read('config/gemini-batches.v0.json'));
const list = read('handoff/docs/claude/MCSA_Screens_List_v1.md').replace(/\r\n/g, '\n');
const blocks = list.split(/\n(?=### )/);
const tracker = JSON.parse(read('docs/plan/screens-612-tracker.json')).rows;
const N = plan.batches.length;
function batchText(b) {
  let entriesText = '';
  for (const idx of b.entries ?? []) {
    const row = tracker[idx];
    const block = blocks.find((x, i) => i > 0 && x.startsWith(`### ${row.code} · ${row.name}`)) ?? `### ${row.code} (entry text not found)`;
    entriesText += `\n---\n**Tracker today:** ${row.status} (${row.how})${row.evidence ? ` — ${row.evidence}` : ''}\n\n${block.split(/\n## /)[0].trim()}\n`;
  }
  return `# BATCH ${b.id} of ${N - 1}: ${b.title}\n\n` +
    `${b.brief ? b.brief.trim() + '\n\n' : ''}` +
    (b.entries?.length ? `## The ${b.entries.length} screens in batch ${b.id} (from MCSA_Screens_List_v1.md, word for word)\n${entriesText}` : '') +
    `\n## When batch ${b.id} is finished\nReply in the format in 00-READ-FIRST.md. The first line of NOTES is "batch ${b.id}, part X of Y".\n`;
}
const one = arg('--batch');
if (one) {
  const b = plan.batches.find((x) => x.id === one);
  if (!b) { console.error(`pack: no batch "${one}" in config/gemini-batches.v0.json`); process.exit(2); }
  const t = batchText(b); fs.writeFileSync(path.join(OUT, `batch-${b.id}.md`), t); written.push([`batch-${b.id}.md`, t.length]);
} else {
  const todo = plan.batches.filter((b) => b.status !== 'done');
  const index = todo.map((b) => `| ${b.id} | ${b.entries?.length || '—'} | ${b.title} |`).join('\n');
  const all = `# MCSA: every batch, in order (${todo.length} batches)\n\n| Batch | Screens | What |\n|---|---|---|\n${index}\n\n` +
    todo.map(batchText).join('\n\n=====================================================================\n\n');
  fs.writeFileSync(path.join(OUT, 'ALL-BATCHES.md'), all); written.push(['ALL-BATCHES.md', all.length]);
  const attach = ['00-READ-FIRST.md', 'ALL-BATCHES.md', 'notes.md', ...written.map(([f]) => f).filter((f) => f.startsWith('code-')).sort()];
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const master = read('tools/gemini/MASTER-PROMPT.md').replaceAll('{{FILES}}', attach.slice(0, -1).join(', ') + ' and ' + attach.at(-1)).replaceAll('{{NFILES}}', words[attach.length] ?? String(attach.length)).replaceAll('{{FIRST}}', todo[0].id).replaceAll('{{LAST}}', todo.at(-1).id).replaceAll('{{COUNT}}', String(todo.length));
  fs.writeFileSync(path.join(OUT, 'MASTER-PROMPT.md'), master); written.push(['MASTER-PROMPT.md', master.length]);
}

for (const [f, n] of written) console.log(`${(n / 1e6).toFixed(2).padStart(5)} MB  ${f}`);
console.log(`pack: wrote ${written.length} files to ${OUT}`);
