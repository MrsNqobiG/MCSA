import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { recoverWithCode } from '$lib/server/identity';
import { setSessionCookie } from '$lib/server/http';
import { nameOnPhone } from '$lib/server/named';
import { MAX_PASSPHRASE } from '$lib/server/auth';
import { limited } from '$lib/server/ratelimit';
import { canonicalHandle } from '$lib/server/handle';

const Body = z.object({ handle: z.string().min(3).max(24), code: z.string().min(8).max(40), newPassphrase: z.string().min(8).max(MAX_PASSPHRASE) });

export const POST: RequestHandler = async ({ request, cookies }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  // recovery is limited harder than sign-in (Gate 0.4): 3 per hour per handle
  const canon = canonicalHandle(parsed.data.handle); // L112: a handle that cannot exist fails here, before any limiter key
  if (!canon) return json({ ok: false }, { status: 400 });
  if (await limited(`recover:${canon}`, 3, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const res = await recoverWithCode(parsed.data);
  if (!res.ok) return json({ ok: false }, { status: 400 });
  setSessionCookie(cookies, res.sessionId); // the session id lives ONLY in the httpOnly cookie
  nameOnPhone(cookies, canon); // F280: it signs him in, so the phone knows whose it is now, as on /recover
  return json({ ok: true, remaining: res.remaining });
};
