// @ts-nocheck
import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { signIn } from '$lib/server/auth';
import { storeConfigured } from '$lib/server/db';

/**
 * Minimal sign-in (Gate 0.4; full sign-up/recovery UI lands in M2).
 * Rate limiting on auth is basic here (per-process): a real limiter is an M2 item
 * in the ledger. The crisis path never needs this route.
 */
const attempts = new Map<string, { n: number; until: number }>();

export const actions = {
  default: async ({ request, cookies }: import('./$types').RequestEvent) => {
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
    cookies.set('mcsa_session', sessionId, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 12
    });
    throw redirect(303, '/expert');
  }
};
;null as any as Actions;