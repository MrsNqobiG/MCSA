import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { notKnown } from '$lib/server/authz';
import type { Actions } from './$types';
import { stopSharing } from '$lib/server/grootman';
import { takeBackAsk } from '$lib/server/plan-backers';
import { planIdOf } from '$lib/plans.js';

/**
 * Batch 12 part 2 · BM-07 Co-sign request sent. "Cancel request" is the existing stop-sharing (L433): the server copy is
 * deleted and the withdrawal recorded (s11(2)(b)). His Plan carries on.
 */
const Stop = z.object({ shareId: z.string().uuid() });

export const actions: Actions = {
  cancel: async ({ locals, request, url }) => {
    if (notKnown(locals)) return fail(503, { message: 'The request was not cancelled. Try again.' });
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const parsed = Stop.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'That request is already gone.' });
    let ok;
    try {
      const { accountId } = locals.session, { shareId } = parsed.data;
      ok = (await takeBackAsk(accountId, shareId)) || (await stopSharing(accountId, shareId)); }
    catch { return fail(503, { message: "We can't tell if the request was cancelled. The fault is on our side. Look at your Plan, and try again if it is still there." }); } // ⟦COPY-UNREVIEWED⟧
    if (!ok) return fail(404, { message: 'That request was not found.' });
    const plan = planIdOf(url.searchParams.get('plan'));
    throw redirect(303, plan === null ? '/better-man/plans' : url.searchParams.get('then') === 'choose' ? `/better-man/plans/cosign/choose?plan=${plan}` : `/better-man/plans/${plan}`);
  }
};
