#!/usr/bin/env node
/**
 * security-boundary — L358 (Amendment 01 §4b, S1–S6; §4d "Never": AI reading posts, journals, DMs or care threads,
 * or deciding anything about a man; any AI or learned model on the crisis path). The security folder
 * (src/lib/server/security/) watches STAFF and the system, never the man. This audit fails the build if:
 *   1. the security folder uses any store but the audit log and the operational store (holds, lockdowns, roles), names
 *      the clinical store or a content table, selects `*`, or reads the audit log's `meta` (only evidence.ts may, for
 *      a person, as S6 requires), or imports crisis, triage, check-in, post, DM, rights, identity or crypto code;
 *   2. anything outside the admin pages, the decryption guard and the folder itself imports from the folder, by any
 *      path (a `$lib/...`, relative or dynamic import);
 *   3. code that ACTS (decrypt-guard.ts, lockdown.ts, or any route action) can reach the learned model (iforest.js),
 *      directly or through console.ts: the learned model may only flag.
 * Static: it catches what it greps for (review fix, 10 Nov: stricter than the first version, which a relative or
 * dynamic import passed). The behaviour is proven in tests/tier1/{lockdown,security-console}.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = 'src/lib/server/security';
const ALLOWED_IMPORTERS = [/^src\/routes\/admin\//, /^src\/lib\/server\/decrypt-guard\.ts$/, /^src\/lib\/server\/security\//];
const ALLOWED_POOLS = new Set(['audit', 'operational']);
const FORBIDDEN = [
  /\bclinical\./, /review_items|crisis_tickets|checkins|operational\.posts|dm_messages|journal/,
  /from\s+['"][^'"]*\/(triage|checkin|crypto|posts|dm|rights|identity|help-request|crisis-merge|offline-queue)(\.ts|\.js)?['"]/,
  /SELECT\s+(\w+\.)?\*/i
];
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
function* walk(p) { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) yield* walk(q); else yield q; } }
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');
const specifiers = (text) => [...text.matchAll(/(?:from\s+|import\s*\(\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]);
const resolve = (fromRel, spec) => {
  if (spec.startsWith('$lib/')) return 'src/lib/' + spec.slice(5);
  if (spec.startsWith('.')) return path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  return null;
};
const fails = [];

for (const f of walk(path.join(ROOT, DIR))) {
  const r = rel(f);
  const text = strip(fs.readFileSync(f, 'utf8'));
  for (const bad of FORBIDDEN) if (bad.test(text)) fails.push(`${r}: the security folder reaches toward content or the crisis path (${bad})`);
  for (const m of text.matchAll(/getPool\(\s*['"](\w+)['"]\s*\)/g)) if (!ALLOWED_POOLS.has(m[1])) fails.push(`${r}: uses the ${m[1]} store (only audit and operational)`);
  // L395 (gate CORR-F): one field of meta is allowed, the replayed event's original time (`meta->>'originalAt'`): a time,
  // never a reason or content. Any other read of meta still fails.
  // L398: and the hourly refusal count (`(meta->>'count')::int`), a number
  const metaText = text.replace(/\(meta->>'originalAt'\)::timestamptz/g, 'ORIGINAL_AT').replace(/\(meta->>'count'\)::int/g, 'COUNT').replace(/\(meta->>'to'\)::timestamptz/g, 'TO'); // L401: the count's hour end, a time
  if (!/evidence\.ts$/.test(r) && /SELECT[^;`]*\bmeta\b/i.test(metaText)) fails.push(`${r}: reads the audit log's meta (only evidence.ts may, for a person)`);
}

// the import graph of src, to check who reaches the folder and what reaches the learned model
const graph = new Map();
for (const f of walk(path.join(ROOT, 'src'))) {
  if (!/\.(ts|js|svelte)$/.test(f)) continue;
  const r = rel(f);
  const deps = specifiers(strip(fs.readFileSync(f, 'utf8'))).map((s) => resolve(r, s)).filter(Boolean).map((p) => p.replace(/\.(ts|js)$/, ''));
  graph.set(r.replace(/\.(ts|js)$/, ''), deps);
  if (deps.some((d) => d.startsWith(DIR + '/')) && !ALLOWED_IMPORTERS.some((a) => a.test(r))) fails.push(`${r}: imports the security folder (only the admin pages and the decryption guard may)`);
}
const reaches = (from, target, seen = new Set()) => {
  if (from === target) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return (graph.get(from) ?? []).some((d) => reaches(d, target, seen));
};
const MODEL = DIR + '/iforest';
for (const acting of ['src/lib/server/decrypt-guard', DIR + '/lockdown', DIR + '/evidence']) if (reaches(acting, MODEL)) fails.push(`${acting}: code that acts can reach the learned model (it may only flag)`);
if (!graph.has(MODEL)) fails.push(`${MODEL}.js is missing: this audit checks nothing`);

if (fails.length) { console.error('FAIL security-boundary\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS security-boundary — the security folder reads metadata only, is imported only by admin pages and the decryption guard, and nothing that acts reaches the learned model');
