#!/usr/bin/env node
/**
 * type-ratchet — L121 (operator 8 Nov 2026, Phase 0 decision 10: the three strictness rules "no `any`, every state
 * handled, zod at every edge"; svelte-check approved under §12.3). Three counts, each against config/type-baseline.json,
 * each allowed only to go DOWN:
 *   1. svelte-check errors, per area (src / tests / tools / other) — the type checker's own verdict;
 *   2. explicit `any` in src (": any", "as any", "<any>", "any[]") — rule 1;
 *   3. request handlers that read a body without a zod schema (src/routes: a POST/PUT/PATCH/DELETE in +server.ts, or a
 *      form action in +page.server.ts, that reads request.json/formData/text and never calls .safeParse/.parse of a schema) — rule 3.
 * And one count that must be nought, whatever the totals say (L885): a name, file or export that isn't there.
 * Rule 2 ("every state handled") has no honest static count; svelte-check's exhaustiveness errors are part of count 1.
 * When a count drops, the audit says so: lower the baseline in the same loop so the gain is locked in.
 * Static and mechanical: it counts what it greps for and what svelte-check reports — nothing more.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { unknownName } from './unknown-names.mjs';
import { checksBody } from './body-checks.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const BASE = path.join(ROOT, 'config', 'type-baseline.json');
const baseline = JSON.parse(fs.readFileSync(BASE, 'utf8'));
const counts = { svelteCheck: { src: 0, tests: 0, tools: 0, other: 0 }, explicitAny: 0, unvalidatedHandlers: 0 };

// 1. svelte-check
const sc = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'svelte-check', 'bin', 'svelte-check'), '--output', 'machine', '--tsconfig', './tsconfig.json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const out = (sc.stdout || '') + (sc.stderr || '');
if (!/COMPLETED/.test(out)) { console.log('FAIL type-ratchet — svelte-check did not complete\n' + out.slice(-800)); process.exit(1); }
const missing = out.split('\n').filter(unknownName);
if (missing.length) { console.log('FAIL type-ratchet — something is used that is not there:\n  ' + missing.map((l) => l.replace(/^\d+ ERROR /, '')).join('\n  ')); process.exit(1); }
for (const line of out.split('\n')) {
  const m = line.match(/ ERROR "([^"]+)"/);
  if (!m) continue;
  const top = m[1].replace(/\\/g, '/').split('/')[0];
  counts.svelteCheck[top === 'src' || top === 'tests' || top === 'tools' ? top : 'other']++;
}

// 2 and 3: walk src
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/generated|mockup$/.test(p)) walk(p, out); } else if (/\.(ts|js|svelte)$/.test(e.name)) out.push(p); } return out; };
const unvalidated = [];
for (const f of walk(path.join(ROOT, 'src'))) {
  const t = fs.readFileSync(f, 'utf8');
  counts.explicitAny += (t.match(/:\s*any\b|\bas any\b|<any>|\bany\[\]/g) || []).length;
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  const isEndpoint = /\+server\.ts$/.test(f) && /export const (POST|PUT|PATCH|DELETE)\b/.test(t);
  const isAction = /\+page\.server\.ts$/.test(f) && /export const actions\b/.test(t);
  if ((isEndpoint || isAction) && /request\.(json|formData|text)\(/.test(t) && !checksBody(t)) unvalidated.push(rel);
}
counts.unvalidatedHandlers = unvalidated.length;

const rises = [], drops = [];
const cmp = (name, now, was) => { if (now > was) rises.push(`${name}: ${was} → ${now}`); else if (now < was) drops.push(`${name}: ${was} → ${now}`); };
for (const k of Object.keys(counts.svelteCheck)) cmp(`svelte-check errors in ${k}`, counts.svelteCheck[k], baseline.svelteCheck[k]);
cmp('explicit any in src', counts.explicitAny, baseline.explicitAny);
cmp('handlers reading a body with no zod schema', counts.unvalidatedHandlers, baseline.unvalidatedHandlers);
if (rises.length) { console.log('FAIL type-ratchet — a count went UP:\n  ' + rises.join('\n  ') + (unvalidated.length ? '\n  unvalidated: ' + unvalidated.join(', ') : '')); process.exit(1); } // --write never writes a rise
if (process.argv.includes('--write')) { fs.writeFileSync(BASE, JSON.stringify({ ...baseline, ...counts, unvalidatedList: unvalidated, writtenAt: new Date().toISOString().slice(0, 10) }, null, 2) + '\n'); console.log('type-ratchet: baseline written'); process.exit(0); }
const total = Object.values(counts.svelteCheck).reduce((a, b) => a + b, 0);
console.log(`PASS type-ratchet — svelte-check errors ${total} (src ${counts.svelteCheck.src}), explicit any ${counts.explicitAny}, unvalidated handlers ${counts.unvalidatedHandlers}` + (drops.length ? ` — LOWER than baseline (${drops.join('; ')}): run with --write to lock it in` : ''));
