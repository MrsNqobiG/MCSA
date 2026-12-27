import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { signOut } from '$lib/server/auth';
import { recordFailOpen } from '$lib/server/metrics';

export const POST: RequestHandler = async ({ locals, cookies }) => {
  const sid = locals.session?.id ?? (locals.sessionUnknown ? cookies.get('mcsa_session') : undefined);
  // The lookup failed, so his session may well exist: it is ended by the cookie itself. If that fails too, say so and leave the
  // cookie: his phone asks again (log-out-owed.js) and never says he is logged out while the server still holds the session.
  try { if (sid) await signOut(sid); }
  catch { recordFailOpen('sign_out_failed'); return json({ ok: false, reason: 'unavailable' }, { status: 503 }); }
  cookies.delete('mcsa_session', { path: '/' }); cookies.delete('mcsa_here', { path: '/' }); // F310
  return json({ ok: true });
};
