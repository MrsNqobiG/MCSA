import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { REASON, aboutMine, nextAgain, sayAgain, teamAgain } from '$lib/server/look-again';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');

/** N57 (F228). What was said about him first. A post opens only when he presses the button, and with a reason in the log, like every other one. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), reading = url.searchParams.has('read'), base = { most: REASON, reading, one: null, enough: false };
  try {
    const [mine, team] = await Promise.all([aboutMine(me.accountId), teamAgain()]);
    if (!reading) return { ...base, down: false, mine, team };
    const { men, ...next } = await nextAgain(me);
    if (next.one) { // written down before anything is shown
      await auditEvent(me.accountId, 'moderate.look_again_opened', { reportId: next.one.id, reason: 'Second reading, to learn' });
      await recordStaffRead(me, [men[0]], 'report_review'); if (next.one.said) await recordStaffRead(me, [men[1]], 'report_filed');
    }
    return { ...base, ...next, down: false, mine, team };
  } catch { return { ...base, down: true, mine: [], team: null }; }
};
const Say = z.object({ id: z.uuid(), would: z.enum(['kept', 'removed']), reason: z.string().trim().min(1).max(REASON) });
const NO = { forbidden: 'You are not a moderator any more. Nothing was saved.', bad_request: 'Pick what you would do, and write why. Nothing was saved.', gone: 'Somebody did this one already, or the post is gone. Nothing was saved.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = staff(locals), f = await request.formData(), kept = { reason: String(f.get('reason') ?? '').slice(0, 400), would: String(f.get('would') ?? '') }, p = Say.safeParse({ id: f.get('id'), ...kept });
    if (!p.success) return fail(400, { ...kept, message: NO.bad_request });
    let r; try { r = await sayAgain(me, p.data.id, p.data.would, p.data.reason); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Try again in a moment.' }); }
    return r.ok ? { said: { same: r.same, was: r.was, note: r.note } } : fail(r.reason === 'forbidden' ? 403 : r.reason === 'bad_request' ? 400 : 409, { ...kept, message: NO[r.reason] });
  }
};
