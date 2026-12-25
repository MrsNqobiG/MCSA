import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { invite, netOpen } from '$lib/server/net';

export const csr = false;
const NOT = {
  closed: 'Not sent. Your Net is not open yet.', not_found: "Not sent. We can't find him.", already: 'You asked him already.',
  full: 'Not sent. Your Net is full.', limit: "Not sent. You've asked as many men as you can today. Try again tomorrow."
};

/** HP-16 */
export const load: PageServerLoad = ({ locals, url }) => ({ signedIn: Boolean(locals.session), open: netOpen(), handle: (url.searchParams.get('handle') ?? '').slice(0, 60) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const handle = z.string().trim().max(60).catch('').parse((await request.formData()).get('handle'));
    if (!handle) return fail(400, { handle, message: 'Not sent. Type his name in MCSA.' });
    const r = await invite(locals.session.accountId, handle);
    if (r.ok) throw redirect(303, '/net?done=asked');
    return fail(r.reason === 'limit' ? 429 : 409, { handle, message: NOT[r.reason] });
  }
};
