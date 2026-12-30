import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Action, Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { answerRota, myRota } from '$lib/server/rota';
import { askSwap, keepShift, letSwapGo, swapsFor, takeSwap } from '$lib/server/rota-swaps';
import { cutsIn } from '$lib/server/power-cuts';

export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin']);
/** N66 (F238): his own shifts on the plan, and his yes or no. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals); try { const [shifts, swaps] = await Promise.all([myRota(me.accountId), swapsFor(me)]); return { down: false, swaps, did: url.searchParams.get('did'), cuts: await cutsIn(shifts).catch(() => null), role: me.role, now: new Date().toISOString(), shifts }; } catch { return { down: true, swaps: { asked: [], taking: [], open: [], more: false }, did: null, cuts: null, role: me.role, now: '', shifts: [] }; }
};
/** N45 (F342): one press about a swap. The rules are the server's (rota-swaps.ts); this only says what came of it. */
const swap = (run: (me: ReturnType<typeof staff>, id: string) => Promise<boolean | 'ok' | 'gone' | 'busy'>, did: string, over: string): Action => async ({ locals, request }) => {
  const me = staff(locals), p = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
  let r: boolean | 'ok' | 'gone' | 'busy' = false; try { if (p.success) r = await run(me, p.data.id); } catch { return fail(503, { message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
  if (r === 'busy') return fail(409, { message: 'You have another shift at that time. Nothing changed.' });
  if (r !== true && r !== 'ok') return fail(409, { message: over });
  throw redirect(303, '/staff/rota?did=' + did);
};
export const actions: Actions = {
  say: async ({ locals, request }) => {
    const me = staff(locals), p = z.object({ id: z.uuid(), say: z.enum(['yes', 'no']) }).safeParse(Object.fromEntries(await request.formData()));
    let r: Awaited<ReturnType<typeof answerRota>> = 'gone'; try { if (p.success) r = await answerRota(me.accountId, p.data.id, p.data.say === 'yes'); } catch { return fail(503, { message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (r !== 'ok') return fail(409, { message: r === 'busy' ? 'You have another shift at that time. Say no to that one first. Nothing changed.' : 'That shift has started or was taken off. Nothing changed.' });
    throw redirect(303, '/staff/rota');
  },
  ask: swap((me, id) => askSwap(me, id), 'asked', 'That shift has started, was taken off, or you said no to it. Nothing changed.'),
  keep: swap((me, id) => keepShift(me, id), 'kept', 'That swap is over already. Look at your shifts below.'),
  take: swap((me, id) => takeSwap(me, id), 'taking', 'A colleague was first, or the shift is not open any more. Nothing changed for you.'),
  let_go: swap((me, id) => letSwapGo(me, id), 'let_go', 'That swap is over already. Look at your shifts below.')
};
