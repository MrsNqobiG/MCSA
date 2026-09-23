import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { signIn, getSession } from '$lib/server/auth';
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
    const sessionId = await signIn(handle, passphrase);
    if (!sessionId) {
      const n = (a?.n ?? 0) + 1;
      attempts.set(key, { n, until: Date.now() + Math.min(2 ** n, 900) * 1000 });
      return fail(400, { message: 'That handle and passphrase do not match.' });
    }
    attempts.delete(key);
    setSessionCookie(cookies, sessionId);
    const who = await getSession(sessionId);
    // a pending expert lands on the design's E3 wall (M3.0), a verified one on the claim view
    throw redirect(303, who?.role === 'expert' ? (who.expertStatus === 'verified' ? '/expert' : '/?screen=pro3') : '/?screen=home');
  }
};
