#!/usr/bin/env node
// Screen scaffolder (operator 15 Dec: "Yes to both" — new screens on the 612 list get their own page; a screen that is
// only a state of an existing one stays inside it). Writes a HIDDEN skeleton for each screen named, so Gemini (or any
// agent) fills content into the right shape instead of inventing one:
//   src/routes/<route>/+page.server.ts  404 everywhere except a demo build (showcaseOn), so a skeleton is never
//                                       reachable as if it worked;
//   src/routes/<route>/+page.svelte     HelpLink first and outside, the look's page shell, an honest "not built yet";
//   config/screens-612.v0.json          status "stub" (counts as still to do; plan-batches keeps it in its batch).
// It writes NO test: a test of a skeleton would be false evidence. The builder writes the real behaviour test and
// sets the status to works/partly with evidence.
// Refuses: a code not on the list; a code already works/closed/roadmap; a route that exists; any help or crisis route
// (those stay plain and hand-built); a route that is not plain lower-case words.
//   node tools/gemini/scaffold.mjs [--into <checkout>] [--dry] CODE=route [CODE=route ...]   e.g. ON-05=welcome/about
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const args = process.argv.slice(2);
/** @param {string} n */
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const INTO = path.resolve(flag('--into') ?? HERE);
const DRY = args.includes('--dry'); if (DRY) args.splice(args.indexOf('--dry'), 1);

const tracker = JSON.parse(fs.readFileSync(path.join(HERE, 'docs', 'plan', 'screens-612-tracker.json'), 'utf8'));
const byCode = new Map(tracker.rows.map((/** @type {{ code: string, status?: string, how?: string }} */ r) => [r.code, r]));
const CFG = path.join(INTO, 'config', 'screens-612.v0.json');
const cfg = fs.existsSync(CFG) ? JSON.parse(fs.readFileSync(CFG, 'utf8')) : { entries: {} };
cfg.entries ??= {};

const PLAIN = /(^|\/)(help|crisis|heavy-day|escalat|sos|emergency)/i;
const ROUTE = /^\/[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;
/** text safe inside Svelte markup and a JS string */
/** @param {string} s */
const safe = (s) => s.replace(/\[[^\]]*\]/g, '').replace(/[{}<>`\\$]/g, '').replace(/\s+/g, ' ').trim();

/**
 * @param {string} code
 * @param {string} route
 * @param {(p: string) => boolean} [existing]
 */
export function check(code, route, existing = (p) => fs.existsSync(p)) {
  const row = byCode.get(code);
  if (!row) return `${code}: not on the 612 list`;
  if (['works', 'closed', 'roadmap'].includes(cfg.entries[code]?.status ?? row.status)) return `${code}: already ${cfg.entries[code]?.status ?? row.status}`;
  if (row.how.startsWith('mock-up inventory')) return `${code}: one of the mock-up's screens; build it inside its existing screen, not as a new page`;
  if (!ROUTE.test(route)) return `${code}: route "${route}" must be /plain-lower-case words`;
  if (PLAIN.test(route) || /^(HP|N2[0-3])\b/.test(code)) return `${code}: help and crisis screens stay plain and hand-built, never scaffolded`;
  if (existing(path.join(INTO, 'src', 'routes', ...route.slice(1).split('/')))) return `${code}: ${route} already exists`;
  return null;
}

/** @param {string} code */
const server = (code) => `import { error } from '@sveltejs/kit';
import { env } from '$lib/server/private-env.js';
import { showcaseOn } from '$lib/server/showcase';

// STUB ${code} — written by tools/gemini/scaffold.mjs. Hidden: a plain 404 except in a demo build, so a skeleton is
// never reachable as if it worked. Replace this file when the screen is built (and set its status with evidence).
export const load = () => {
  if (!showcaseOn(env)) error(404, 'Not found');
  return {};
};
`;
/** @param {string} code @param {string} name */
const page = (code, name) => `<script lang="ts">
  // STUB ${code} · ${name} — skeleton from tools/gemini/scaffold.mjs. Build it from its entry in the 612 list with the
  // kit ($lib/look/kit/index.js); keep HelpLink first and outside the shell.
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
</script>

<svelte:head><title>${name} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-stub="${code}">
    <p class="lk-label">Demo build · not built yet</p>
    <h1>${name}</h1>
    <EmptyState icon="spark" text="This screen isn't built yet." />
  </main>
</LookPage>
`;

if (import.meta.url.endsWith('/scaffold.mjs') && process.argv[1]?.replace(/\\/g, '/').endsWith('/scaffold.mjs')) {
  if (!args.length) { console.error('usage: scaffold.mjs [--into <checkout>] [--dry] CODE=route ...'); process.exit(2); }
  const done = [], refused = [];
  for (const a of args) {
    const m = /^([^=]+)=\/?([^:]*)$/.exec(a); // leading slash optional (Git Bash rewrites /x into a Windows path)
    if (!m) { refused.push(`${a}: write CODE=route`); continue; }
    const code = m[1], route = '/' + m[2];
    const why = check(code, route);
    if (why) { refused.push(why); continue; }
    const name = safe(byCode.get(code).name);
    const dir = path.join(INTO, 'src', 'routes', ...route.slice(1).split('/'));
    if (!DRY) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, '+page.server.ts'), server(code));
      fs.writeFileSync(path.join(dir, '+page.svelte'), page(code, name));
      cfg.entries[code] = { status: 'stub', evidence: `src/routes${route}/ (skeleton, hidden outside demo builds)`, note: 'scaffolded; no test yet' };
    }
    done.push(`${code} → ${route}  "${name}"`);
  }
  if (!DRY && done.length) fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
  for (const d of done) console.log(`${DRY ? 'would write' : 'wrote'} ${d}`);
  for (const r of refused) console.error(`REFUSED ${r}`);
  process.exit(refused.length ? 1 : 0);
}
