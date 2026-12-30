import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { AGREEMENT, AGREED_WORDS, sign } from '$lib/server/partners';
import { partnerHere, signedIn } from '$lib/server/partner-form';
import { DOWN, NO } from '$lib/partner-says';

// plain page: the app's own code is not loaded here
export const csr = false;
/** CP-03 how partners work here (F268). He signs the words that are on this page, not others. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const p = await partnerHere(signedIn(locals, '/partner/agreement')); if (!p) throw error(404, 'This page is for community partners.');
  return { cards: AGREEMENT.cards, wording: AGREED_WORDS, p: p === 'down' ? null : p };
};
const Form = z.object({ wording: z.string().max(80).catch(''), yes: z.literal('yes').optional().catch(undefined) });
export const actions: Actions = { default: async ({ locals, request }) => {
  const id = signedIn(locals, '/partner/agreement'), f = Form.parse(Object.fromEntries(await request.formData())); if (!f.yes) return fail(400, { message: 'Tick the box first. Nothing was saved.' }); let r;
  try { r = await sign(id, 'agreement', f.wording); } catch { return fail(503, { message: DOWN }); } if (!r.ok) return fail(409, { message: NO[r.reason] }); throw redirect(303, '/partner?did=signed');
} };
