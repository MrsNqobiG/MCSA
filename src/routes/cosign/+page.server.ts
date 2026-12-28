import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { mySharedGoals, myGrootman, stopSharing } from '$lib/server/grootman';
import { notKnown } from '$lib/server/authz';
import { askedOfMe, myBackers, takeBackAsk } from '$lib/server/plan-backers';

/**
 * F12 · the Plans his brothers asked him to back, and the copies of his own that brothers and his grootman have. The second list comes from
 * the server alone, so he can take a copy back after deleting the Plan or changing phones. A failed read is said as such.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=%2Fcosign');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId;
  try {
    const [asks, mine, shares, groot] = await Promise.all([askedOfMe(me), myBackers(me), mySharedGoals(me), myGrootman(me)]);
    return { failed: false, asks: asks.map(({ id, handle, title, answer }) => ({ id, handle, title, answer })), mine: [...mine.map(({ shareId, title, by }) => ({ shareId, title, by })), ...shares.map(({ shareId, title }) => ({ shareId, title, by: groot?.handle ?? null }))] };
  } catch { return { failed: true, asks: [], mine: [] }; }
};

const Id = z.object({ shareId: z.uuid() });
export const actions: Actions = {
  takeBack: async ({ locals, request }) => {
    if (notKnown(locals)) return fail(503, { message: 'MCSA could not do that. He still has the copy. Try again.' });
    if (!locals.session) throw redirect(303, '/signin?next=%2Fcosign');
    const p = Id.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'That copy is already gone.' });
    try { const me = locals.session.accountId, id = p.data.shareId;
      return (await takeBackAsk(me, id)) || (await stopSharing(me, id)) ? { message: 'Taken back. His copy is deleted.' } : fail(404, { message: 'That copy is already gone.' }); }
    catch { return fail(503, { message: 'MCSA could not do that. He still has the copy. Try again.' }); }
  }
};
