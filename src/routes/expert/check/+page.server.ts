import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, isStaff } from '$lib/server/authz';
import { LOOK_WORDS, askVerificationLook, myCheck } from '$lib/server/experts';

// plain page: the app's own code is not loaded here
export const csr = false;
/** his own only: somebody who applied as a professional, checked or not */
const applicant = (locals: App.Locals) => {
  if (!locals.session) throw error(401, 'Sign in first.');
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) throw error(403, 'This page is for professionals who asked to join.');
  return locals.session;
};
/** PR-03, PR-04 (F195) */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = applicant(locals), base = { most: LOOK_WORDS, asked: url.searchParams.has('asked') };
  try { return { ...base, down: false, check: await myCheck(me.accountId) }; } catch { return { ...base, down: true, check: null }; }
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = applicant(locals), words = z.string().max(5000).catch('').parse((await request.formData()).get('words'));
    let r; try { r = await askVerificationLook(me.accountId, words); } catch { return fail(503, { words, message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'too_long' ? 400 : 409, { words, message: r.reason === 'too_long' ? `That is too long: ${LOOK_WORDS} letters at most. Nothing was sent.` : 'You can\'t ask for a second look now. Nothing was sent.' });
    throw redirect(303, '/expert/check?asked');
  }
};
