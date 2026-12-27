import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { revealRegistration } from '$lib/server/experts';
import { REASON_MOST, answerLook, endPause, pauseModerator, rolesTaken, takeRoleAway } from '$lib/server/role-removal';
import { staffLeavingSoon } from '$lib/server/staff-step-back';
import { QUIET_DAYS, RECHECK_MONTHS, recordRecheck, staffWithAccess } from '$lib/server/staff-access';

// plain page: the app's own code is not loaded here
export const csr = false;

/** AD-03, AD-05 (F171). Admins only. Staff details only: nothing a man wrote is here. */
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { months: RECHECK_MONTHS, quietDays: QUIET_DAYS, saved: url.searchParams.has('saved'), removed: url.searchParams.has('removed'), paused: url.searchParams.get('paused'), looked: url.searchParams.get('looked'), me: me.accountId, most: REASON_MOST };
  try { return { ...base, down: false, staff: await staffWithAccess(me), leaving: Object.fromEntries(await staffLeavingSoon()) as Record<string, string>, taken: await rolesTaken(me) }; } catch { return { ...base, down: true, staff: [], leaving: {} as Record<string, string>, taken: [] }; }
};
const Show = z.object({ id: z.uuid(), why: z.string().trim().min(1).max(200) });
const Check = z.object({ id: z.uuid(), result: z.enum(['same', 'changed', 'missing']), note: z.string().trim().min(1).max(300) });
const SAY = {
  forbidden: 'Only an admin can see a registration number.', reason_required: 'Write why first. Your reason is written down with it.',
  not_found: 'That check is not due any more, or he gave no number.', held: 'Your reading is stopped for now: many private things were opened in a short time. An admin looks at it.',
  lockdown: 'Numbers are closed to every staff account during a security lockdown.', unavailable: 'Numbers cannot be shown right now: the record of who read what is not reachable. Try again in a few minutes.'
};
const Remove = z.object({ id: z.uuid(), was: z.enum(['admin', 'moderator', 'expert']), reason: z.string().trim().min(1).max(REASON_MOST) });
const NOT_TAKEN = { forbidden: 'You are not an admin any more, so nothing changed.', bad_reason: 'Write why first. Nothing changed.', own_role: 'You can\'t take your own role away. Ask another admin. Nothing changed.', changed: 'This person\'s role changed since you opened the page. Nothing changed now. Look again below.' };
const Answer = z.object({ id: z.uuid(), outcome: z.enum(['stays', 'changes']), reason: z.string().trim().min(1).max(REASON_MOST) });
const NOT_ANSWERED = { forbidden: NOT_TAKEN.forbidden, bad_reason: 'Pick what you decide, and write why. Nothing changed.', own: 'You took this role away, so a different admin must answer. Nothing changed.', gone: 'This one has an answer already. Nothing changed.',
  already: 'A different role already waits for an admin to decide for this person. Answer this one after that. Nothing changed.', no_such: 'The role can\'t be given back now: this person has a staff role again, or is leaving. Nothing changed.' };
const Pause = z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(REASON_MOST) });
const EndPause = Pause.extend({ outcome: z.enum(['back', 'ended']) });
const NOT_ENDED = { forbidden: NOT_TAKEN.forbidden, bad_reason: NOT_ANSWERED.bad_reason, own: 'You paused this moderator, so a different admin must give the access back. Nothing changed.', gone: 'This pause is over already, or this person has a staff role again. Nothing changed.', no_such: 'This person is leaving, so the access can\'t be given back. Nothing changed.' };
export const actions: Actions = {
  // MD-25 (L982)
  pause: async ({ locals, request }) => {
    const me = admin(locals), p = Pause.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: NOT_TAKEN.bad_reason });
    let r; try { r = await pauseModerator(me, p.data.id, p.data.reason); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list below: if this person is still on it, nothing changed.' }); }
    if (!r.ok) return fail(409, { message: NOT_TAKEN[r.reason] });
    throw redirect(303, '/admin/access?paused=open');
  },
  endPause: async ({ locals, request }) => {
    const me = admin(locals), p = EndPause.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: NOT_ENDED.bad_reason });
    let r; try { r = await endPause(me, p.data.id, p.data.outcome, p.data.reason); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
    if (!r.ok) return fail(409, { message: NOT_ENDED[r.reason] });
    throw redirect(303, `/admin/access?paused=${p.data.outcome}`);
  },
  look: async ({ locals, request }) => {
    const me = admin(locals), p = Answer.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: NOT_ANSWERED.bad_reason });
    let r; try { r = await answerLook(me, p.data.id, p.data.outcome, p.data.reason); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
    if (!r.ok) return fail(409, { message: NOT_ANSWERED[r.reason] });
    throw redirect(303, `/admin/access?looked=${r.next}`);
  },
  remove: async ({ locals, request }) => {
    const me = admin(locals), p = Remove.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: NOT_TAKEN.bad_reason });
    let r; try { r = await takeRoleAway(me, p.data.id, p.data.was, p.data.reason); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list below: if this person is still on it, nothing changed.' }); }
    if (!r.ok) return fail(409, { message: NOT_TAKEN[r.reason] });
    throw redirect(303, '/admin/access?removed');
  },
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
