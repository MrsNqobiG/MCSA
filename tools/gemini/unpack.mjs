#!/usr/bin/env node
// Gemini text-only workflow, part 2: UNPACK (operator, 12 Dec 2026).
// Reads Gemini's reply (one or more .txt/.md files the operator downloaded or saved from the Gemini tab) and lays the
// files it names over a checkout. Nothing is committed: review and checks come after (memory: gemini-browser-handback).
//
//   node tools/gemini/unpack.mjs <reply files or a folder of them> [--into <checkout>] [--dry]
//
// Reply format (00-READ-FIRST.md tells Gemini):
//   ===== NOTES =====            … free text …          ===== END NOTES =====
//   ===== FILE: src/x.svelte =====  … whole file …      ===== END FILE =====
//   ===== DELETE: src/old.ts =====
// Anything outside the markers (code fences, chat words) is ignored. Parts may be split across several files; they
// are read in file-name order, and a FILE block may not span two files.
//
// Guards (each refusal is printed; the rest still lands):
//   - paths must be relative, inside the checkout, under an allowed folder;
//   - never: generated files, the crisis lines or card, CLAUDE.md, CI, package.json / lockfile (§12.3), .env*;
//   - a file that looks cut short ("rest unchanged", "... existing code") is refused: Gemini must send whole files.

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (k) => args.includes(k);
const val = (k) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : undefined; };
const INTO = path.resolve(val('--into') ?? process.cwd());
const DRY = flag('--dry');
const inputs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--into');
if (!inputs.length) { console.error('usage: node tools/gemini/unpack.mjs <reply files|folder> [--into <checkout>] [--dry]'); process.exit(2); }

const files = inputs.flatMap((p) => fs.statSync(p).isDirectory()
  ? fs.readdirSync(p).filter((f) => /\.(txt|md)$/i.test(f)).sort().map((f) => path.join(p, f)) : [p]);

const ALLOW = /^((src|config|tests|db\/migrations|docs|static|tools|scripts)\/|SECURITY\.md$)/;
// DENY patterns are tested against the lower-cased path.
const DENY = [
  [/^src\/lib\/generated\//, 'generated file: edit its config and regenerate'],
  [/crisis-lines|crisis-card|^static\/help|heavy-day/i, 'crisis numbers / crisis card: never by an agent'],
  [/^\.github\//, 'CI'], [/(^|\/)package(-lock)?\.json$/, 'dependencies: §12.3 stop'], [/(^|\/)\.env/, 'secrets'],
  [/^claude\.md$|^operator\//, 'operator documents']
];
const CUT = /(\.\.\.|…)\s*\(?(rest|existing|unchanged|remaining|same as before|other)|\/\/\s*(rest|remaining) of (the )?(file|code)|<!--\s*\.\.\.\s*-->/i;

const notes = []; const writes = new Map(); const deletes = new Set(); const refused = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
  let mode = null; let cur = null; let buf = [];
  for (const line of lines) {
    const fm = /^===== FILE: (.+?) =====\s*$/.exec(line);
    const dm = /^===== DELETE: (.+?) =====\s*$/.exec(line);
    if (mode === 'file') {
      if (/^===== END FILE =====\s*$/.test(line)) { writes.set(cur, buf.join('\n') + '\n'); mode = null; buf = []; continue; }
      if (fm || /^===== (NOTES|DELETE)/.test(line)) { refused.push([cur, 'no END FILE line before the next block: file may be cut short']); mode = null; buf = []; }
      else { buf.push(line); continue; }
    }
    if (mode === 'notes') { if (/^===== END NOTES =====\s*$/.test(line)) { mode = null; } else notes.push(line); continue; }
    if (/^===== NOTES =====\s*$/.test(line)) { mode = 'notes'; continue; }
    if (fm) { cur = fm[1].trim().replace(/\\/g, '/'); mode = 'file'; buf = []; continue; }
    if (dm) deletes.add(dm[1].trim().replace(/\\/g, '/'));
  }
  if (mode === 'file') refused.push([cur, `${path.basename(f)} ended inside this file (no END FILE): send it whole in one part`]);
}

function check(p) {
  const norm = path.posix.normalize(p);
  if (path.isAbsolute(p) || /^[a-z]:/i.test(p) || norm.startsWith('..') || norm !== p) return 'path must be relative and plain';
  // Windows file names ignore case and trailing dots/spaces, and treat ':' as a stream: refuse anything that could
  // name a different file on disk than the one the rules below check.
  if (p.split('/').some((c) => !c || /[.\s]$/.test(c) || /[:<>|?*"~\\\x00-\x1f]/.test(c))) return 'path has a part Windows would read differently (trailing dot/space, : stream, ~ short name, backslash)';
  const low = p.toLowerCase();
  for (const [re, why] of DENY) if (re.test(low)) return why;
  if (!ALLOW.test(p)) return 'outside the allowed folders (src, config, tests, db/migrations, docs, static, tools, scripts)';
  // The real target must stay inside the checkout even through a link.
  let dir = path.resolve(INTO, path.dirname(p));
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  const real = fs.realpathSync(dir); const root = fs.realpathSync(INTO);
  if (real !== root && !real.startsWith(root + path.sep)) return 'resolves outside the checkout';
  // …and the file itself must not be a link (a write or delete would follow it).
  try { if (fs.lstatSync(path.resolve(INTO, p)).isSymbolicLink()) return 'the target is a link'; } catch { /* does not exist yet */ }
  return null;
}

let wrote = 0; let removed = 0;
for (const [p, body] of writes) {
  const why = check(p) ?? (CUT.test(body) ? 'looks cut short ("rest unchanged" / "..."): send the whole file' : null);
  if (why) { refused.push([p, why]); continue; }
  const abs = path.join(INTO, p);
  const isNew = !fs.existsSync(abs);
  if (!DRY) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, body); }
  console.log(`${isNew ? 'new    ' : 'changed'} ${p}`); wrote++;
}
for (const p of deletes) {
  const why = check(p); if (why) { refused.push([p, `delete refused: ${why}`]); continue; }
  if (!DRY && fs.existsSync(path.join(INTO, p))) fs.rmSync(path.join(INTO, p));
  console.log(`deleted ${p}`); removed++;
}
for (const [p, why] of refused) console.log(`REFUSED ${p} — ${why}`);
if (notes.length && !DRY) {
  const nf = path.join(INTO, '.gemini-notes.md');
  fs.writeFileSync(nf, notes.join('\n') + '\n');
  console.log(`notes → ${nf}`);
}
console.log(`unpack${DRY ? ' (dry run)' : ''}: ${wrote} written, ${removed} deleted, ${refused.length} refused, from ${files.length} reply file(s) into ${INTO}`);
process.exit(refused.length ? 1 : 0);
