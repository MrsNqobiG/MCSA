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
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const args = process.argv.slice(2);
const production = args.includes('--production');
const fi = args.indexOf('--file');
const FILE = fi >= 0 ? path.resolve(args[fi + 1]) : path.join(ROOT, 'config', 'prelaunch-gates.v0.json');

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
    if (path.relative(ROOT, p).startsWith('..') || !fs.existsSync(p)) fails.push(`${id}: source file does not exist: ${src.file}`);
    else if (!norm(fs.readFileSync(p, 'utf8')).includes(norm(src.quote))) fails.push(`${id}: quote not found in ${src.file} — a gate must cite what its source actually says`);
  }

  if (g?.signedOff === true) {
    const s = g.signoff;
    if (!s || typeof s.by !== 'string' || !s.by.trim()) fails.push(`${id}: signed off with no signoff.by (only a named person signs)`);
    if (!s || typeof s.on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.on) || s.on > today) fails.push(`${id}: signoff.on must be a YYYY-MM-DD date, not in the future`);
    if (!s || typeof s.evidence !== 'string' || !fs.existsSync(path.join(ROOT, s.evidence))) fails.push(`${id}: signoff.evidence must name a file that exists`);
  } else if (g?.signoff != null) {
    fails.push(`${id}: carries a signoff but signedOff is not true`);
  }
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
