import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { openPending } from '$lib/server/mfa';
import { relyingParty, verifyAuthentication } from '$lib/server/passkeys';
import { setSessionCookie } from '$lib/server/http';
import { limited, overLimit } from '$lib/server/ratelimit';

/** L74 — finish sign-in with a passkey: one fresh session on success; a failure counts against the code budget. */
type Pending = { accountId: string; handle: string; exp: number };

export const POST: RequestHandler = async ({ cookies, url, request }) => {
  const p = openPending<Pending>(cookies.get('mcsa_mfa'));
  if (!p) return json({ ok: false, reason: 'no_pending_signin' }, { status: 401 });
  if (await overLimit(`mfa:${p.accountId}`, 6)) return json({ ok: false, reason: 'rate_limited' }, { status: 429 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || typeof body.id !== 'string') return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await verifyAuthentication(p.accountId, body, relyingParty(url));
  if (!res.ok) { await limited(`mfa:${p.accountId}`, 6, 5 * 60 * 1000); return json({ ok: false, reason: res.reason }, { status: 400 }); }
  cookies.delete('mcsa_mfa', { path: '/' });
  setSessionCookie(cookies, res.sessionId);
  return json({ ok: true, next: '/signin/next' });
};
