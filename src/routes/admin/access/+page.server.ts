import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { revealRegistration } from '$lib/server/experts';
import { QUIET_DAYS, RECHECK_MONTHS, recordRecheck, staffWithAccess } from '$lib/server/staff-access';

// plain page: the app's own code is not loaded here
export const csr = false;

/** AD-03, AD-05 (F171). Admins only. Staff details only: nothing a man wrote is here. */
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { months: RECHECK_MONTHS, quietDays: QUIET_DAYS, saved: url.searchParams.has('saved') };
  try { return { ...base, down: false, staff: await staffWithAccess(me) }; } catch { return { ...base, down: true, staff: [] }; }
};
const Show = z.object({ id: z.uuid(), why: z.string().trim().min(1).max(200) });
const Check = z.object({ id: z.uuid(), result: z.enum(['same', 'changed', 'missing']), note: z.string().trim().min(1).max(300) });
const SAY = {
  forbidden: 'Only an admin can see a registration number.', reason_required: 'Write why first. Your reason is written down with it.',
  not_found: 'That check is not due any more, or he gave no number.', held: 'Your reading is stopped for now: many private things were opened in a short time. An admin looks at it.',
  lockdown: 'Numbers are closed to every staff account during a security lockdown.', unavailable: 'Numbers cannot be shown right now: the record of who read what is not reachable. Try again in a few minutes.'
};
export const actions: Actions = {
  show: async ({ locals, request }) => {
    const me = admin(locals), p = Show.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: SAY.reason_required });
    const r = await revealRegistration(me, p.data.id, p.data.why, 'recheck').catch(() => ({ ok: false as const, reason: 'unavailable' as const }));
    return r.ok ? { shown: { id: p.data.id, number: r.registration } } : fail(r.reason === 'not_found' ? 404 : r.reason === 'unavailable' ? 503 : 403, { message: SAY[r.reason] });
  },
  check: async ({ locals, request }) => {
    const me = admin(locals), p = Check.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Pick what you found, and write a short note. Nothing was saved.' });
    let r; try { r = await recordRecheck(me, p.data.id, p.data.result, p.data.note); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!r.ok) return fail(409, { message: 'That check is not due any more. Someone may have just done it.' });
    throw redirect(303, '/admin/access?saved');
  }
};
