import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { shareGoal } from '$lib/server/grootman';
import { planIdOf } from '$lib/plans.js';

/**
 * Batch 12 part 2 · N116 Choose a co-signer. The send is the existing, consent-recorded grootman share (L433,
 * $lib/server/grootman shareGoal): the same fields and the same recorded wording as /goals. Only his grootman can
 * co-sign today; the other choices on the page say they are not built. Sharing is asked here, once.
 */
const Share = z.object({ title: z.string().min(1).max(300), step: z.string().min(1).max(300), days: z.coerce.number().int().min(0).max(100000), consented: z.literal('on') });

export const actions: Actions = {
  share: async ({ locals, request, url }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first to ask your grootman to co-sign.' });
    const plan = planIdOf(url.searchParams.get('plan'));
    if (plan === null) return fail(400, { message: 'That Plan was not found. Nothing was sent.' });
    const parsed = Share.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Tick the box to share. Nothing was sent.' });
    let r;
    try {
      r = await shareGoal(locals.session.accountId, { title: parsed.data.title, step: parsed.data.step, daysShowedUp: parsed.data.days, consented: true });
    } catch {
      return fail(503, { message: 'No connection to the server, so nothing was sent. Your Plan carries on.' });
    }
    if (r.ok) throw redirect(303, `/better-man/plans/cosign/sent?plan=${plan}`);
    if (r.reason === 'no_grootman') return fail(409, { message: "You don't have a grootman yet. Nothing was sent." });
    return fail(400, { message: 'Could not send that. Nothing was sent.' });
  }
};
