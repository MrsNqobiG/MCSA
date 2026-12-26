import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { RETURNED_LINE } from '$lib/server/triage';
import cfg from '../../../../config/pro-practice.v0.json';
import triage from '../../../../config/triage.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;
const mins = (s: number) => (s === 60 ? '1 minute' : `${Math.round(s / 60)} minutes`);
const FILL: Record<string, string> = { lease: mins(triage.claimLeaseSeconds), fallback: mins(triage.tier1TimeoutSeconds), returned: RETURNED_LINE };
const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => FILL[k]);

/**
 * PR-19 (F250). Made-up tickets only. Nothing is stored and no queue, ticket or audit log is touched: his picks travel in the
 * address (`a`, one digit each), so a practice ticket can't end up in the real queue, or a real one here.
 */
export const load: PageServerLoad = ({ locals, url }) => {
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  requireStaff(locals, ['expert'], 'verified expert role');
  const picks: number[] = [];
  for (const c of url.searchParams.get('a') ?? '') { const s = cfg.steps[picks.length]; if (!s || !(/\d/.test(c) && Number(c) < s.picks.length)) break; picks.push(Number(c)); }
  const done = picks.map((p, i) => ({ title: cfg.steps[i].title, picked: cfg.steps[i].picks[p], same: cfg.steps[i].best.includes(p), best: cfg.steps[i].best.map((b) => cfg.steps[i].picks[b]), why: fill(cfg.steps[i].why) }));
  const s = cfg.steps[picks.length];
  return { a: picks.join(''), of: cfg.steps.length, last: done.at(-1) ?? null, all: s ? [] : done, end: s ? [] : cfg.end,
    step: s ? { title: s.title, scene: s.scene.map(fill), queue: s.queue ?? [], ask: s.ask, picks: s.picks } : null };
};
