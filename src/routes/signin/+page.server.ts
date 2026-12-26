import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { passphraseStep, createSession } from '$lib/server/auth';
import { sealPending } from '$lib/server/mfa';
import { auditEvent } from '$lib/server/audit';
import { storeConfigured } from '$lib/server/db';
import { setSessionCookie } from '$lib/server/http';

/**
 * Sign-in (Gate 0.4). L112: the passphrase step and its limit live in auth.passphraseStep — shared across servers,
 * members locked after five failures, staff only delayed (operator 8 Nov 2026). The crisis path never needs this route.
 */

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    if (!storeConfigured('operational')) return fail(503, { message: 'Accounts are unavailable right now. The help button still works.', handle: '' });
    const form = await request.formData();
    const handle = String(form.get('handle') ?? '').slice(0, 64);
    const passphrase = String(form.get('passphrase') ?? '');
    const step = await passphraseStep(handle, passphrase);
    if (step.kind === 'limited') return fail(429, { message: 'Too many attempts. Wait a few minutes and try again.', handle });
    if (step.kind === 'bad') return fail(400, { message: 'That handle and passphrase do not match.', handle });
    const who = step.who;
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
