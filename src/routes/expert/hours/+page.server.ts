import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { BOOK_TIMES, openHours, setOpenHours, WEEK } from '$lib/server/bookings';
import type { Actions, PageServerLoad } from './$types';

/** N45 (L1140): the times in a week a verified professional takes sessions. Plain form: works with no scripts. */
const Open = z.array(z.string().max(12)).max(60);
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  return { times: BOOK_TIMES, week: WEEK, open: await openHours(me.accountId) };
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const parsed = Open.safeParse((await request.formData()).getAll('open'));
    if (!parsed.success) return fail(400, { saved: false });
    await setOpenHours(me.accountId, parsed.data); // it keeps only the times it knows
    return { saved: true };
  }
};
