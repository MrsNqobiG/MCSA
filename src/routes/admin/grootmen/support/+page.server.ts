import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { AHEAD_DAYS, logSupport, supportList } from '$lib/server/grootman-support';
import { dayFromNow } from '$lib/sa-time';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** GM-43 (F175). Admins only: for now the founders are the coordinator. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { today: dayFromNow(0), first: dayFromNow(-AHEAD_DAYS), last: dayFromNow(AHEAD_DAYS), saved: url.searchParams.has('saved') };
  try { return { ...base, down: false, men: await supportList(me) }; } catch { return { ...base, down: true, men: [] }; }
};
const day = z.union([z.literal('').transform(() => null), z.iso.date()]);
const Form = z.object({ grootman: z.string().trim().min(1).max(60), talkedOn: day, note: z.string().trim().max(600), nextOn: day });
const SAY = { empty: 'Give the day you spoke, or the day of the next talk. Nothing was saved.', bad_day: 'Pick a day you spoke that is not in the future, and a next talk within six months. Nothing was saved.', not_grootman: 'He walks with nobody now, so nothing was saved.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), p = Form.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Check the days, and keep the note under 600 letters. Nothing was saved.' });
    const e = p.data, kept = { grootman: e.grootman, talkedOn: e.talkedOn ?? '', note: e.note, nextOn: e.nextOn ?? '' };
    if (e.note && !e.talkedOn) return fail(400, { kept, message: 'Give the day you spoke, so the note has a day. Nothing was saved.' });
    let r; try { r = await logSupport(me, e.grootman, { talkedOn: e.talkedOn, note: e.note || null, nextOn: e.nextOn }); } catch { return fail(503, { kept, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!r.ok) return fail(r.reason === 'not_grootman' ? 409 : 400, { kept, message: SAY[r.reason] });
    throw redirect(303, '/admin/grootmen/support?saved');
  }
};
