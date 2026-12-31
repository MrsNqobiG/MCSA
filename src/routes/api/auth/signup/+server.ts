import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { signUp } from '$lib/server/identity';
import { signUpAgain } from '$lib/server/sign-up-again';
import { storeConfigured } from '$lib/server/db';
import { setSessionCookie } from '$lib/server/http';
import { limited } from '$lib/server/ratelimit';
import { INVITE_COOKIE, plainCode, useInvite } from '$lib/server/invites';
import { log } from '$lib/server/log';
import { signupClosed } from '$lib/server/data-mode';

const Body = z.object({
  handle: z.string().min(3).max(24),
  passphrase: z.string().min(1), // its length is signUp's to refuse, so he is told why
  role: z.enum(['member', 'expert']).default('member'),
  acks: z.array(z.boolean()).length(3),
  consents: z.array(z.boolean()).length(4)
});

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  // L821: only made-up data may be here (DATA_MODE): no new account, and the way to help is in the answer
  if (signupClosed()) return json({ ok: false, reason: 'signup_closed', helpUrl: '/help' }, { status: 403 });
  if (!storeConfigured('operational')) return json({ ok: false, reason: 'unavailable' }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  // Per-IP, and deliberately generous: on SA mobile networks (carrier-grade NAT) thousands of
  // men share one address, so a tight per-IP cap would lock out a whole township at once.
  if (await limited(`signup:${getClientAddress()}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  let res = await signUp(parsed.data);
  if (!res.ok && res.reason === 'handle_taken' && parsed.data.role === 'member') res = (await signUpAgain(parsed.data)) ?? res; // L1107: his account was made, the answer never reached him
  if (!res.ok) return json(res, { status: res.reason === 'handle_taken' ? 409 : 400 });
  setSessionCookie(cookies, res.sessionId, res.handle);
  // ON-31 (L1114): his invite is used up now he has an account. It can never cost him the account, or his recovery codes
  const invite = plainCode(cookies.get(INVITE_COOKIE) ?? '');
  if (invite) {
    cookies.delete(INVITE_COOKIE, { path: '/' });
    await useInvite(invite).catch(() => { log.error('invite_not_marked_used'); });
  }
  // recovery codes leave the server here only; signUpAgain makes new ones, it never repeats these
  return json({ ok: true, handle: res.handle, recoveryCodes: res.recoveryCodes });
};
