import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { ANSWER_MOST, giveMySide, mySides } from '$lib/server/report-account';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role').accountId;

/** PR-54 (F218). His own only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { return { most: ANSWER_MOST, sides: await mySides(me) }; } catch { return { most: ANSWER_MOST, sides: null }; }
};
const Side = z.object({ id: z.uuid(), words: z.string().trim().min(1).max(ANSWER_MOST) });
const SAY = { bad_request: `Write your side first, up to ${ANSWER_MOST} letters. Nothing was sent.`, closed: 'The team has finished with this one, so nothing was sent.', given: 'You already gave your side on this one. Nothing new was sent.' };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData(), id = String(f.get('id') ?? ''), words = String(f.get('words') ?? '').replace(/\r\n/g, '\n').slice(0, ANSWER_MOST + 1), p = Side.safeParse({ id, words });
    if (!p.success) return fail(400, { id, words, message: SAY.bad_request });
    let r; try { r = await giveMySide(me, p.data.id, p.data.words); } catch { return fail(503, { id, words, message: 'MCSA could not save that. Your words are still here. Send them again in a moment.' }); }
    return r.ok ? { sent: p.data.id } : fail(409, { id, words, message: SAY[r.reason] });
  }
};
