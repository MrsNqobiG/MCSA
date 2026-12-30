import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isStaff } from '$lib/server/authz';
import { mfaRequiredFor } from '$lib/server/mfa';
import { relyingParty, verifyRegistration } from '$lib/server/passkeys';
import { setSessionCookie } from '$lib/server/http';

/** L74 — finish enrolling: verify (user verification required), store the PUBLIC key, rotate sessions. */
const STAFF = ['expert', 'moderator', 'admin'] as const;

export const POST: RequestHandler = async ({ locals, url, request, cookies }) => {
  if (!locals.session) throw error(401, 'sign in first');
  if (!isStaff(locals.session, STAFF) || !mfaRequiredFor(locals.session)) throw error(403, 'privileged role required');
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || typeof body.id !== 'string') return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await verifyRegistration(locals.session.accountId, body, relyingParty(url));
  if (!res.ok) return json({ ok: false, reason: res.reason }, { status: 400 });
  setSessionCookie(cookies, res.sessionId, locals.session.handle);
  return json({ ok: true, next: '/signin/next' });
};
