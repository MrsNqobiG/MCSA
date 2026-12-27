#!/usr/bin/env node
/**
 * two-queues — M6's separation, enforced by the build (CLAUDE.md §8 M6: "abuse ≠ distress;
 * enforcement logic never touches a distress disclosure"; resilience addendum RT: every defect
 * leaves a guard). Fails if:
 *   1. enforcement code (reports module, /moderate) names anything clinical;
 *   2. the distress path (/review, the pre-sort in posts.ts) names the enforcement table or hides a post;
 *   3. any gesture-only handler (pointer/touch/contextmenu/long-press) appears in src/ or the
 *      generated UI — every action is a single activation of a real control (accessibility v3.4, E4).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
// code, not prose: comments may (and should) explain the separation without tripping the guard
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
const read = (p) => stripComments(fs.readFileSync(path.join(ROOT, p), 'utf8'));
function* walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) yield* walk(p); else yield p; } }
const fails = [];

const ENFORCEMENT = ['src/lib/server/reports.ts', 'src/lib/server/leave-distress.ts', 'src/routes/moderate/+page.server.ts', 'src/routes/moderate/+page.svelte', 'src/routes/api/reports/+server.ts', 'src/routes/moderate/decisions/+page.server.ts', 'src/routes/moderate/decisions/+page.svelte', 'src/lib/server/unchecked-words.ts', 'src/routes/moderate/unchecked/+page.server.ts', 'src/routes/moderate/unchecked/+page.svelte', 'src/lib/server/post-holds.ts', 'src/lib/server/spam-burst.ts', 'src/lib/server/bans.ts', 'src/lib/server/report-detail.ts', 'src/routes/moderate/held/+page.server.ts', 'src/routes/moderate/burst/+page.server.ts', 'src/routes/moderate/bans/+page.server.ts', 'src/routes/moderate/report/[id]/+page.server.ts']; // GH2: the decision log
for (const f of ENFORCEMENT) {
  const t = read(f);
  for (const bad of [/\bclinical\b/i, /review_items/, /getPool\(\s*['"]clinical['"]\s*\)/, /crisis_tickets/, /\bcheckins\b/]) if (bad.test(t)) fails.push(`${f}: enforcement code names the distress/clinical side (${bad})`);
}
// L978: whatever writes a notice, a pause or a ban on a man asks first if the review queue has his post (leave-distress.ts). A new road fails here until it does.
for (const f of fs.readdirSync(path.join(ROOT, 'src/lib/server')).filter((n) => n.endsWith('.ts') && n !== 'notices.ts')) {
  const t = read(`src/lib/server/${f}`);
  if (/\bwriteNotices\(|INSERT INTO operational\.(bans|staff_notices)\b/.test(t) && !/await mayLandOnHim\(/.test(t) && !/return ref \? mayLandOnHim\(/.test(t)) fails.push(`src/lib/server/${f}: something lands on a man without asking if the review queue has his post (mayLandOnHim)`);
}
const DISTRESS = ['src/routes/review/+page.server.ts', 'src/routes/review/+page.svelte'];
for (const f of DISTRESS) {
  const t = read(f);
  for (const bad of [/operational\.reports/, /hidden\s*=\s*true/, /\$lib\/server\/reports/]) if (bad.test(t)) fails.push(`${f}: the distress queue reaches into enforcement (${bad})`);
}
{
  const t = read('src/lib/server/posts.ts'); // the pre-sort path may only ever queue for a human — never hide, never report
  for (const bad of [/hidden\s*=\s*true/, /operational\.reports/]) if (bad.test(t)) fails.push(`src/lib/server/posts.ts: the pre-sort path touches enforcement (${bad})`);
}
// E4: no gesture-only interaction anywhere in the app or the generated UI
const GESTURE = /\b(on:?(pointerdown|pointerup|touchstart|touchend|touchmove|mousedown|contextmenu|dblclick|dragstart|drop))\s*=/i;
for (const dir of ['src']) for (const f of walk(path.join(ROOT, dir))) {
  if (!/\.(svelte|ts|js)$/.test(f)) continue;
  const t = fs.readFileSync(f, 'utf8');
  const m = t.match(GESTURE);
  if (m) fails.push(`${path.relative(ROOT, f)}: gesture handler ${m[1]} — every action must be a single activation of a real control (E4)`);
}
// RS2: red-team fixtures are never seeded or shown — nothing under src/ or tools/seed-*.mjs may read tests/fixtures
for (const f of [...walk(path.join(ROOT, 'src')), ...fs.readdirSync(path.join(ROOT, 'tools')).filter((n) => /^seed-/.test(n)).map((n) => path.join(ROOT, 'tools', n))]) {
  if (/\.(svelte|ts|js|mjs)$/.test(f) && /tests[\\/]fixtures/.test(fs.readFileSync(f, 'utf8'))) fails.push(`${path.relative(ROOT, f)}: reads tests/fixtures — red-team fixtures are never seeded or shown (RS2)`);
}
if (fails.length) { console.error('FAIL two-queues\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS two-queues — enforcement and distress cannot see each other; no gesture-only handlers');
