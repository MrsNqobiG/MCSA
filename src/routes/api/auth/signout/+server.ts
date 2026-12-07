import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { signOut } from '$lib/server/auth';

export const POST: RequestHandler = async ({ locals, cookies }) => {
  if (locals.session) await signOut(locals.session.id);
  else if (locals.sessionError) {
    // L651 (gate 3): the lookup failed, so the session may well exist. End it by the cookie itself (signOut needs no lookup);
    // if even that fails, say so: the phone must not tell him he is signed out while the server still holds his session.
    const sid = cookies.get('mcsa_session');
    try { if (sid) await signOut(sid); }
    catch { return json({ ok: false, reason: 'unavailable' }, { status: 503 }); }
  }
  cookies.delete('mcsa_session', { path: '/' });
  return json({ ok: true });
};
