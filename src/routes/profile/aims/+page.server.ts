import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { AIM_GROUPS, AIMS_FOR, AIMS_MOST, aimsOf, leadsTo, saveAims } from '$lib/server/aims';
import { THEMES } from '$lib/goals.js';
import crews from '../../../../config/crews-community.v0.json';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N98 (F172). His own only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { groups: AIM_GROUPS, most: AIMS_MOST, saved: url.searchParams.has('saved') };
  if (!locals.session) return { ...base, state: 'signed_out' as const, now: null, next: [] };
  try {
    const now = await aimsOf(locals.session.accountId);
    const next = leadsTo(now.picks).map((a) => { const [t, i] = a.plan.split('.'); return { label: a.label, plan: a.plan, starter: THEMES.find((x) => x.id === t)?.starters[Number(i)] ?? '', theme: a.theme, crew: crews.crews.themes.find((x) => x.id === a.theme)?.label ?? '' }; });
    return { ...base, state: 'ok' as const, now, next };
  } catch { return { ...base, state: 'down' as const, now: null, next: [] }; }
};
const Form = z.object({ picks: z.array(z.string().max(24)).max(20), who: z.enum(AIMS_FOR) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first. Nothing was saved.' });
    const f = await request.formData(), p = Form.safeParse({ picks: f.getAll('aim'), who: f.get('who') });
    if (!p.success) return fail(400, { message: 'Pick who can see them. Nothing was saved.' });
    if (await limited(`aims:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { kept: p.data, message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    let r; try { r = await saveAims(locals.session.accountId, p.data); } catch { return fail(503, { kept: p.data, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!r.ok) return fail(400, { kept: p.data, message: `Pick at most ${AIMS_MOST}. Nothing was saved.` });
    throw redirect(303, '/profile/aims?saved');
  }
};
