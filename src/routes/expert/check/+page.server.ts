import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { requireApplicant } from '$lib/server/authz';
import { LOOK_WORDS, askVerificationLook, myCheck } from '$lib/server/experts';

// plain page: the app's own code is not loaded here
export const csr = false;
/** PR-03, PR-04 (F195) */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireApplicant(locals), base = { most: LOOK_WORDS, asked: url.searchParams.has('asked') };
  try { return { ...base, down: false, check: await myCheck(me.accountId) }; } catch { return { ...base, down: true, check: null }; }
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireApplicant(locals), words = z.string().max(5000).catch('').parse((await request.formData()).get('words'));
    if (await limited(`expert-look:${me.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { words, message: 'Too many tries. Your words are still here. Try again in an hour.' });
    let r; try { r = await askVerificationLook(me.accountId, words); } catch { return fail(503, { words, message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'too_long' ? 400 : 409, { words, message: r.reason === 'too_long' ? `That is too long: ${LOOK_WORDS} letters at most. Nothing was sent.` : 'You can\'t ask for a second look now. Nothing was sent.' });
    throw redirect(303, '/expert/check?asked');
  }
};
