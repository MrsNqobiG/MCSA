import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { onCallState } from '$lib/server/bookings';
import { claimWorry, myClaimedWorries, waitingWorries } from '$lib/server/worried';

// plain forms: the app's own code is not loaded here
export const csr = false;

/** PR-11 — the worries that wait, and the ones he holds. No name and no words here: those open on the worry's own page, after a reason. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ id: z.uuid().catch('') });
const NOT = {
  taken: 'Another professional claimed this one first.',
  gone: 'You cannot claim this one: it is not waiting any more, or you are not on call.',
  lockdown: 'You cannot claim a worry now: a security lockdown is on. You can still read the ones you already held. Help requests can still be claimed.'
};

export const load: PageServerLoad = async ({ locals, url }) => {
  const me = expert(locals);
  const [waiting, mine, roster] = await Promise.all([waitingWorries(me.accountId), myClaimedWorries(me.accountId), onCallState(me.accountId)]);
  return { onCall: roster?.active === true, waiting, mine, done: url.searchParams.get('done') };
};

export const actions: Actions = {
  claim: async ({ locals, request }) => {
    const me = expert(locals);
    const { id } = Form.parse(Object.fromEntries(await request.formData()));
    const r = await claimWorry(id, me.accountId);
    if (r === 'won' || r === 'yours') throw redirect(303, `/expert/worries/${id}`);
    return fail(409, { message: NOT[r] });
  }
};
