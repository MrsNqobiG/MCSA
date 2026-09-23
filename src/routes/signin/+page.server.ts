import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { authenticate, createSession } from '$lib/server/auth';
import { sealPending } from '$lib/server/mfa';
import { auditEvent } from '$lib/server/audit';
import { storeConfigured } from '$lib/server/db';
import { setSessionCookie } from '$lib/server/http';

/**
 * Minimal sign-in (Gate 0.4; full sign-up/recovery UI lands in M2).
 * Rate limiting on auth is basic here (per-process): a real limiter is an M2 item
 * in the ledger. The crisis path never needs this route.
 */
const attempts = new Map<string, { n: number; until: number }>();

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    if (!storeConfigured('operational')) return fail(503, { message: 'Accounts are unavailable right now. The help button still works.' });
    const form = await request.formData();
    const handle = String(form.get('handle') ?? '').slice(0, 64);
    const passphrase = String(form.get('passphrase') ?? '');
    const key = handle.toLowerCase();
    const a = attempts.get(key);
    if (a && a.n >= 5 && Date.now() < a.until) {
      return fail(429, { message: 'Too many attempts. Wait a few minutes and try again.' });
    }
    const who = await authenticate(handle, passphrase);
    if (!who) {
      const n = (a?.n ?? 0) + 1;
      attempts.set(key, { n, until: Date.now() + Math.min(2 ** n, 900) * 1000 });
      return fail(400, { message: 'That handle and passphrase do not match.' });
    }
    attempts.delete(key);
    if (who.mfaEnrolled) {
      // M3.4: no session yet — an encrypted ten-minute token names the account; /mfa asks for the code
      cookies.set('mcsa_mfa', sealPending({ accountId: who.accountId, handle: who.handle }), { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600 });
      throw redirect(303, '/mfa');
    }
    const sessionId = await createSession(who.accountId);
    await auditEvent(who.accountId, 'auth.signin', {});
    setSessionCookie(cookies, sessionId);
    // a pending expert lands on the design's E3 wall (M3.0); verified staff go to their surface (or to MFA enrolment first, via authz)
    throw redirect(303, '/signin/next');
  }
};
