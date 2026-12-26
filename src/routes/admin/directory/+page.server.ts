import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { closeProblem, markCorrected, MOST_HOW, problemsFor } from '$lib/server/directory-problems';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** L838 (HP-32): what people say is wrong in the directory. Closing one changes nothing in the directory. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), base = { most: MOST_HOW, closed: url.searchParams.has('closed'), corrected: url.searchParams.has('corrected') };
  try { return { ...base, all: await problemsFor(me) }; } catch { return { ...base, all: null }; }
};
const Close = z.object({ id: z.string().max(80).catch(''), times: z.coerce.number().int().catch(0), outcome: z.enum(['right', 'fix']).nullable().catch(null), how: z.string().max(5000).catch('') });
const NO = { forbidden: 'Only an admin can close this.', no_how: 'Nothing was saved. Write how you checked it.', too_long: `Nothing was saved. Use at most ${MOST_HOW} characters.`, moved: 'Nothing was saved. Somebody else closed this, or a new report came in. Look at it again.' };
export const actions: Actions = { default: async ({ locals, request }) => {
  const me = admin(locals), f = Object.fromEntries(await request.formData());
  if ('corrected' in f) {
    let ok; try { ok = await markCorrected(me, String(f.corrected)); } catch { return fail(503, { id: '', how: '', outcome: null, message: 'MCSA could not save that. Press it again in a moment.' }); }
    if (!ok) return fail(409, { id: '', how: '', outcome: null, message: 'Nothing was saved. It is not on the list any more.' }); throw redirect(303, '/admin/directory?corrected');
  }
  const { id, times, outcome, how } = Close.parse(f), kept = { id, how, outcome }; if (!outcome) return fail(400, { ...kept, message: 'Nothing was saved. Pick what you found.' });
  let r; try { r = await closeProblem(me, id, times, outcome, how); } catch { return fail(503, { ...kept, message: 'MCSA could not save that. Press it again in a moment.' }); }
  if (r !== 'ok') return fail(r === 'moved' ? 409 : r === 'forbidden' ? 403 : 400, { ...kept, message: NO[r] }); throw redirect(303, '/admin/directory?closed');
} };
