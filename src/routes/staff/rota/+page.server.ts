import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { answerRota, myRota } from '$lib/server/rota';
import { cutsIn } from '$lib/server/power-cuts';

export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin']);
/** N66 (F238): his own shifts on the plan, and his yes or no. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals); try { const shifts = await myRota(me.accountId); return { down: false, cuts: await cutsIn(shifts).catch(() => null), role: me.role, now: new Date().toISOString(), shifts }; } catch { return { down: true, cuts: null, role: me.role, now: '', shifts: [] }; }
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = staff(locals), p = z.object({ id: z.uuid(), say: z.enum(['yes', 'no']) }).safeParse(Object.fromEntries(await request.formData()));
    let r: Awaited<ReturnType<typeof answerRota>> = 'gone'; try { if (p.success) r = await answerRota(me.accountId, p.data.id, p.data.say === 'yes'); } catch { return fail(503, { message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (r !== 'ok') return fail(409, { message: r === 'busy' ? 'You have another shift at that time. Say no to that one first. Nothing changed.' : 'That shift has started or was taken off. Nothing changed.' });
    throw redirect(303, '/staff/rota');
  }
};
