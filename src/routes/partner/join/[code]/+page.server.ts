import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { acceptLink, readLink, wrongPerson, type LinkState } from '$lib/server/partners';
import { DOWN, NO } from '$lib/partner-says';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N123 (F268). Anybody who holds the link may open it; it shows nothing about the admin who made it. Opening it changes nothing: messaging apps open links too. */
const busy = (ip: string) => limited(`partner-join:${ip}`, 60, 60 * 60 * 1000);
export const load: PageServerLoad = async ({ locals, params, url, setHeaders, getClientAddress }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });
  const base = { me: locals.session ? { handle: locals.session.handle, member: locals.session.role === 'member' } : null, did: url.searchParams.get('did') };
  if (await busy(getClientAddress())) throw error(429, 'Too many tries. Wait an hour.');
  let state: LinkState | null = null; try { state = await readLink(params.code.slice(0, 80)); } catch { /* the page says so */ } return { ...base, state };
};
export const actions: Actions = {
  yes: async ({ locals, params, getClientAddress }) => {
    if (!locals.session) return fail(401, { message: 'You are signed out. Sign in, then open the link again. Nothing changed.' });
    if (await busy(getClientAddress())) return fail(429, { message: 'Too many tries. Wait an hour. Nothing changed.' });
    let r; try { r = await acceptLink(locals.session, params.code.slice(0, 80)); } catch { return fail(503, { message: 'MCSA could not save that. Press it again in a moment: it counts once.' }); }
    if (!r.ok) return fail(409, { message: NO[r.reason] }); throw redirect(303, '/partner?did=joined');
  },
  wrong: async ({ params, getClientAddress }) => {
    if (await busy(getClientAddress())) return fail(429, { message: 'Too many tries. Wait an hour. Nothing changed.' });
    try { await wrongPerson(params.code.slice(0, 80)); } catch { return fail(503, { message: DOWN }); } throw redirect(303, '?did=wrong');
  }
};
