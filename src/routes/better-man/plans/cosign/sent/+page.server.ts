import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions } from './$types';
import { stopSharing } from '$lib/server/grootman';
import { takeBackAsk, tellDone } from '$lib/server/plan-backers';
import { limited } from '$lib/server/ratelimit';
import { planIdOf } from '$lib/plans.js';

/**
 * Batch 12 part 2 · BM-07 Co-sign request sent. "Cancel request" is the existing stop-sharing (L433): the server copy is
 * deleted and the withdrawal recorded (s11(2)(b)). His Plan carries on.
 */
const Stop = z.object({ shareId: z.string().uuid() });

export const actions: Actions = {
  // F402 (BM-32): from his answer page, which has no server part of its own, so what came of it goes back in the address
  did: async ({ locals, request, url }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData())), plan = planIdOf(url.searchParams.get('plan')), me = locals.session.accountId;
    if (await limited(`plan-did:${me}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. He was not told. Try again in an hour.' });
    let ok; try { ok = parsed.success && (await tellDone(me, parsed.data.shareId)); } catch { return fail(503, { message: 'No connection to the server, so we can’t say if he was told. Open the Plan again to see.' }); }
    throw redirect(303, plan === null ? '/better-man/plans' : `/better-man/plans/cosign/answer?plan=${plan}&told=${ok ? 'yes' : 'no'}`);
  },
  cancel: async ({ locals, request, url }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That request is already gone.' });
    let ok;
    try {
      const { accountId } = locals.session, { shareId } = parsed.data;
      ok = (await takeBackAsk(accountId, shareId)) || (await stopSharing(accountId, shareId)); }
    catch { return fail(503, { message: 'No connection to the server, so the request was not cancelled. Try again.' }); }
    if (!ok) return fail(404, { message: 'That request was not found.' });
    const plan = planIdOf(url.searchParams.get('plan'));
    throw redirect(303, plan === null ? '/better-man/plans' : url.searchParams.get('then') === 'choose' ? `/better-man/plans/cosign/choose?plan=${plan}` : `/better-man/plans/${plan}`);
  }
};
