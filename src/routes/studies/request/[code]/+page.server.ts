import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { MOST, readRequest, sendCode, type Seen } from '$lib/server/research-requests';
import { NO } from '$lib/request-says';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N76 (F271). Whoever holds the link: no account. It shows no man, no admin, and no number before two admins agreed. */
const busy = (ip: string) => limited(`research-request:${ip}`, 60, 60 * 60 * 1000);
export const load: PageServerLoad = async ({ params, url, setHeaders, getClientAddress }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' }); const base = { most: MOST, sent: url.searchParams.has('sent') };
  if (await busy(getClientAddress())) throw error(429, 'Too many tries. Wait an hour.');
  let r: Seen | null = null, down = false; try { r = await readRequest(params.code.slice(0, 80)); } catch { down = true; } return { ...base, r, down };
};
const text = z.string().max(60_000).catch(''), Send = z.object({ question: text, code: text });
export const actions: Actions = {
  default: async ({ params, request, getClientAddress }) => {
    const kept = Send.parse(Object.fromEntries(await request.formData())); if (await busy(getClientAddress())) return fail(429, { message: 'Too many tries. Wait an hour. Nothing was sent.', kept }); let r;
    try { r = await sendCode(params.code.slice(0, 80), kept.question, kept.code); } catch { return fail(503, { message: 'MCSA could not save that. Press it again in a moment: it counts once.', kept }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept }); throw redirect(303, '?sent');
  }
};
