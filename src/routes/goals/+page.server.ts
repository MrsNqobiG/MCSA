import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { STEP_MAX } from '$lib/plans.js';
import { myGrootman, mySharedGoals, shareGoal, stopSharing } from '$lib/server/grootman';
import { myBackers, takeBackAsk } from '$lib/server/plan-backers';

/**
 * L433 — the goals themselves live encrypted on his phone (client-side). This server load adds only the part that MUST
 * be on the server: the goals he has chosen to share with his grootman, so he can see the co-sign and stop sharing
 * after a reload. Sharing and stopping are form actions (they work without JavaScript and survive a reload).
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false, hasGrootman: false, shares: [], backers: [] };
  const me = locals.session.accountId;
  const [groot, shares, backers] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me)]);
  return { signedIn: true, hasGrootman: !!groot, shares, backers: backers.map(({ shareId, ref }) => ({ shareId, ref })) };
};

const Share = z.object({ title: z.string().min(1).max(300), step: z.string().min(1).max(STEP_MAX), days: z.coerce.number().int().min(0).max(100000), consented: z.literal('on') });
const Stop = z.object({ shareId: z.string().uuid() });

export const actions: Actions = {
  share: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first to share a goal.' });
    const parsed = Share.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Tick the box to share, and keep the goal under 300 characters.' });
    const r = await shareGoal(locals.session.accountId, { title: parsed.data.title, step: parsed.data.step, daysShowedUp: parsed.data.days, consented: true });
    if (r.ok) return { message: 'Shared with your grootman. He can co-sign it.' };
    if (r.reason === 'no_grootman') return fail(409, { message: "You don't have a grootman set up yet. Nothing was shared." });
    return fail(400, { message: 'Could not share that. Nothing was sent.' });
  },
  stopShare: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That share is already gone.' });
    const { accountId } = locals.session, { shareId } = parsed.data;
    const ok = (await takeBackAsk(accountId, shareId)) || (await stopSharing(accountId, shareId)); // F12: a brother's copy or his grootman's
    return ok ? { message: 'Stopped sharing. The copy he had is deleted.' } : fail(404, { message: 'That share was not found.' });
  }
};
