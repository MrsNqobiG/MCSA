import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { acceptInvite, readInvite, wrongPerson } from '$lib/server/staff-invites';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-26 (F219). Anybody who holds the link may open it; it shows nothing about the admin who made it. Opening it changes nothing: messaging apps open links too. */
const busy = (ip: string) => limited(`staff-join:${ip}`, 60, 60 * 60 * 1000);
export const load: PageServerLoad = async ({ locals, params, url, setHeaders, getClientAddress }) => {
  setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  const me = locals.session ? { handle: locals.session.handle, member: locals.session.role === 'member' } : null;
  if (await busy(getClientAddress())) throw error(429, 'Too many tries. Wait an hour.');
  try { return { me, down: false, did: url.searchParams.get('did'), state: await readInvite(params.code.slice(0, 80)) }; } catch { return { me, down: true, did: null, state: 'unknown' as const }; }
};
const NO = {
  used: 'Somebody has used this link already. Nothing changed. Ask the admin who sent it for a new one.', over: 'This link does not work any more. Nothing changed. Ask the admin who sent it for a new one.',
  unknown: 'We do not know this link. Copy the whole link and open it again.', staff: 'You have a staff role here already, so nothing changed.', banned: 'You can\'t take part for now, so you can\'t join the team. Nothing changed.',
  asked: 'A role for you is waiting for an admin already. Nothing changed.'
};
export const actions: Actions = {
  yes: async ({ locals, params, getClientAddress }) => {
    if (!locals.session) return fail(401, { message: 'You are signed out. Sign in, then open the link again. Nothing changed.' });
    if (await busy(getClientAddress())) return fail(429, { message: 'Too many tries. Wait an hour. Nothing changed.' });
    let r; try { r = await acceptInvite(locals.session, params.code.slice(0, 80)); } catch { return fail(503, { message: 'MCSA could not save that. Press it again in a moment: it counts once.' }); }
    if (!r.ok) return fail(409, { message: NO[r.reason] });
    throw redirect(303, '?did=yes');
  },
  wrong: async ({ params, getClientAddress }) => {
    if (await busy(getClientAddress())) return fail(429, { message: 'Too many tries. Wait an hour. Nothing changed.' });
    try { await wrongPerson(params.code.slice(0, 80)); } catch { return fail(503, { message: 'MCSA could not save that. Try again in a moment.' }); }
    throw redirect(303, '?did=wrong');
  }
};
