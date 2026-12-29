import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { NOTICE, noticeRead, readNotice, WORDING } from '$lib/server/staff-notice';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role');

/** MD-01 (F180). His own only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), base = { notice: NOTICE, wording: WORDING, desk: me.role === 'expert' ? '/expert' : me.role === 'moderator' ? '/moderate' : '/admin' };
  try { return { ...base, down: false, read: await noticeRead(me.accountId) }; } catch { return { ...base, down: true, read: null }; }
};
const Form = z.object({ wording: z.string().max(64) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = staff(locals), p = Form.safeParse(Object.fromEntries(await request.formData()));
    let ok, first = false; try { first = !(await noticeRead(me.accountId)); ok = p.success && (await readNotice(me.accountId, p.data.wording)); } catch { return fail(503, { message: 'MCSA could not write that down. Nothing changed. Try again.' }); }
    if (!ok) return fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was written down.' });
    throw redirect(303, first ? '/staff/choices?new' : '/staff/notice'); // F433: a new staff member goes on: his choices, then making it work for him
  }
};
