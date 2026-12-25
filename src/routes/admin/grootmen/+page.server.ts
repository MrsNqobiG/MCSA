import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { restingGrootmen } from '$lib/server/grootman-break';
import { pausedGrootmen } from '$lib/server/grootman-pause';
import { leavingGrootmen } from '$lib/server/grootman-step-back';
import { MOST, suggest, waitingMen, withdraw } from '$lib/server/grootman-match';

/** GM-40 to GM-42 and the first part of GM-45 (F148, F149): the men who wait, and the men whose grootman is on a break. Admins
 *  only; everyone named has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { most: MOST, paused: await pausedGrootmen(me), waiting: await waitingMen(me), leaving: await leavingGrootmen(me), resting: await restingGrootmen(me) };
};

const Pick = z.object({ ask: z.uuid(), grootman: z.string().trim().min(1).max(60) });
export const actions: Actions = {
  suggest: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = Pick.safeParse({ ask: form.get('ask'), grootman: form.get('grootman') });
    if (!p.success) return fail(400, { message: 'Pick a grootman first. Nothing was sent.' });
    return (await suggest(me.accountId, p.data.ask, p.data.grootman)) ? { message: 'Sent. Both men are asked.' } : fail(409, { message: 'That pair is not possible any more. Nothing was sent. The list below is up to date.' });
  },
  withdraw: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), id = z.uuid().safeParse((await request.formData()).get('ask'));
    return id.success && (await withdraw(me.accountId, id.data)) ? { message: 'Taken back. He is waiting again.' } : fail(409, { message: 'That was already answered. The list below is up to date.' });
  }
};
