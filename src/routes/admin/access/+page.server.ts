import { pagesOf } from '$lib/server/http';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { revealRegistration } from '$lib/server/experts';
import { REASON_MOST, STOPS, answerLook, liftStop, TAKEN_PAGE, rolesTaken, takeRoleAway } from '$lib/server/role-removal';
import { staffLeavingSoon } from '$lib/server/staff-step-back';
import { QUIET_DAYS, RECHECK_MONTHS, recordRecheck, staffWithAccess } from '$lib/server/staff-access';

// plain page: the app's own code is not loaded here
export const csr = false;

/** AD-03, AD-05 (F171). Admins only. Staff details only: nothing a man wrote is here. */
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { months: RECHECK_MONTHS, quietDays: QUIET_DAYS, saved: url.searchParams.has('saved'), removed: url.searchParams.has('removed'), looked: url.searchParams.get('looked'), lifted: url.searchParams.get('lifted'), me: me.accountId, most: REASON_MOST };
  const pages = pagesOf(url), many = TAKEN_PAGE * pages;
  try { const all = await rolesTaken(me, many + 1); return { ...base, down: false, pages, next: all.length > many ? pages + 1 : null, staff: await staffWithAccess(me), leaving: Object.fromEntries(await staffLeavingSoon()) as Record<string, string>, taken: all.slice(0, many) }; } catch { return { ...base, down: true, pages: 1, next: null, staff: [], leaving: {} as Record<string, string>, taken: [] }; }
};
const Show = z.object({ id: z.uuid(), why: z.string().trim().min(1).max(200) });
const Check = z.object({ id: z.uuid(), result: z.enum(['same', 'changed', 'missing']), note: z.string().trim().min(1).max(300) });
const SAY = {
  forbidden: 'Only an admin can see a registration number.', reason_required: 'Write why first. Your reason is written down with it.',
  not_found: 'That check is not due any more, or he gave no number.', held: 'Your reading is stopped for now: many private things were opened in a short time. An admin looks at it.',
  lockdown: 'Numbers are closed to every staff account during a security lockdown.', unavailable: 'Numbers cannot be shown right now: the record of who read what is not reachable. Try again in a few minutes.'
};
const Remove = z.object({ id: z.uuid(), was: z.enum(['admin', 'moderator', 'expert']), kind: z.enum(STOPS), reason: z.string().trim().min(1).max(REASON_MOST) });
const Lift = z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(REASON_MOST) });
const NOT_LIFTED = { forbidden: 'You are not an admin any more, so nothing changed.', bad_reason: 'Write why first. Nothing changed.', gone: 'This stop is not there any more: another admin lifted it, or he sent a newer paper. Nothing changed.' };
const NOT_TAKEN = { forbidden: 'You are not an admin any more, so nothing changed.', bad_reason: 'Pick what happens, and write why. Nothing changed.', own_role: 'You can\'t take your own role away. Ask another admin. Nothing changed.', changed: 'This person\'s role changed since you opened the page. Nothing changed now. Look again below.' };
const Answer = z.object({ id: z.uuid(), outcome: z.enum(['stays', 'changes']), reason: z.string().trim().min(1).max(REASON_MOST) });
const NOT_ANSWERED = { forbidden: NOT_TAKEN.forbidden, bad_reason: 'Pick what you decide, and write why. Nothing changed.', own: 'You took this role away, so a different admin must answer. Nothing changed.', gone: 'This one has an answer already. Nothing changed.' };
/** F519: a refused form gives the words back to the form they came from */
const keep = (at: string, raw: Record<string, unknown>, field: string) => ({ at, id: String(raw.id ?? ''), words: String(raw[field] ?? '').slice(0, 1000) });
export const actions: Actions = {
  look: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), kept = keep('look', raw, 'reason'), p = Answer.safeParse(raw);
    if (!p.success) return fail(400, { kept, message: NOT_ANSWERED.bad_reason });
    let r; try { r = await answerLook(me, p.data.id, p.data.outcome, p.data.reason); } catch { return fail(503, { kept, message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
    if (!r.ok) return fail(409, { kept, message: NOT_ANSWERED[r.reason] });
    throw redirect(303, `/admin/access?looked=${r.next}`);
  },
  remove: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), kept = keep('remove', raw, 'reason'), p = Remove.safeParse(raw);
    if (!p.success) return fail(400, { kept, message: NOT_TAKEN.bad_reason });
    let r; try { r = await takeRoleAway(me, p.data.id, p.data.was, p.data.reason, p.data.kind); } catch { return fail(503, { kept, message: 'MCSA could not save that. Look at the list below: if this person is still on it, nothing changed.' }); }
    if (!r.ok) return fail(409, { kept, message: NOT_TAKEN[r.reason] });
    throw redirect(303, '/admin/access?removed');
  },
  lift: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), kept = keep('lift', raw, 'reason'), p = Lift.safeParse(raw);
    if (!p.success) return fail(400, { kept, message: NOT_LIFTED.bad_reason });
    let r; try { r = await liftStop(me, p.data.id, p.data.reason); } catch { return fail(503, { kept, message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
    if (!r.ok) return fail(409, { kept, message: NOT_LIFTED[r.reason] });
    throw redirect(303, `/admin/access?lifted=${r.next}`);
  },
  show: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), kept = keep('show', raw, 'why'), p = Show.safeParse(raw);
    if (!p.success) return fail(400, { kept, message: SAY.reason_required });
    const r = await revealRegistration(me, p.data.id, p.data.why, 'recheck').catch(() => ({ ok: false as const, reason: 'unavailable' as const }));
    return r.ok ? { shown: { id: p.data.id, number: r.registration } } : fail(r.reason === 'not_found' ? 404 : r.reason === 'unavailable' ? 503 : 403, { kept, message: SAY[r.reason] });
  },
  check: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), kept = keep('check', raw, 'note'), p = Check.safeParse(raw);
    if (!p.success) return fail(400, { kept, message: 'Pick what you found, and write a short note. Nothing was saved.' });
    let r; try { r = await recordRecheck(me, p.data.id, p.data.result, p.data.note); } catch { return fail(503, { kept, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!r.ok) return fail(409, { kept, message: 'That check is not due any more. Someone may have just done it.' });
    throw redirect(303, '/admin/access?saved');
  }
};
