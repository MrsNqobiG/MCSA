import { fail, redirect, type Cookies } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert } from '$lib/server/authz';
import { completeSignIn, hasTotp, openPending } from '$lib/server/mfa';
import { NotReadable } from '$lib/server/crypto';
import { hasPasskey } from '$lib/server/passkeys';
import { setSessionCookie } from '$lib/server/http';
import { overLimit, guardedAttempt } from '$lib/server/ratelimit';
import { storeConfigured } from '$lib/server/db';

/**
 * Sign-in, step two: the authenticator code for an enrolled account. The passphrase step left an
 * encrypted, ten-minute, httpOnly token (mcsa_mfa) naming the account — no session exists yet.
 * Rate-limited per account; a replayed code is refused by the server (mfa.ts). Plain form: works
 * with JavaScript disabled. The help route is never behind this page.
 */
/** His token does not open: it ran out, or the server's key changed a moment ago. The page says so (L942). */
const startAgain = (cookies: Cookies) => cookies.get('mcsa_mfa') ? '/signin?again' : '/signin';
type Pending = { accountId: string; handle: string; exp: number };

export const load: PageServerLoad = async ({ cookies, locals }) => {
  if (locals.session) throw redirect(303, isPendingExpert(locals.session) ? '/?screen=pro3' : '/');
  const p = openPending<Pending>('sign-in', cookies.get('mcsa_mfa'));
  if (!p) throw redirect(303, startAgain(cookies));
  // L74: offer what he enrolled — a passkey, the 6-digit code, or both (the code works without JavaScript)
  const [passkey, code] = await Promise.all([hasPasskey(p.accountId), hasTotp(p.accountId)]);
  return { handle: p.handle, passkey, code };
};

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    if (!storeConfigured('operational')) return fail(503, { message: 'Accounts are unavailable right now. The help button still works.' });
    const p = openPending<Pending>('sign-in', cookies.get('mcsa_mfa'));
    if (!p) throw redirect(303, startAgain(cookies));
    // L51: only FAILED codes count — six wrong codes in five minutes lock the account's code step; an honest sign-in never uses the budget
    if (await overLimit(`mfa:${p.accountId}`, 6)) return fail(429, { message: 'Too many codes tried. Wait five minutes and sign in again.' });
    const form = await request.formData();
    const code = String(form.get('code') ?? '').trim().slice(0, 12);
    if (!/^\d{6}$/.test(code.replace(/\s+/g, ''))) return fail(400, { message: 'Enter the 6-digit code from your authenticator app.' });
    // L105: the try is reserved BEFORE the code is checked (refunded on success), so a burst cannot get past six
    const g = await guardedAttempt(`mfa:${p.accountId}`, 6, 5 * 60 * 1000, () => completeSignIn(p.accountId, code)).catch((e) => { if (e instanceof NotReadable) return null; throw e; });
    if (!g) return fail(503, { message: 'We could not check your code. The fault is on our side, not yours, and it is recorded. If you added a passkey, use that. If not, sign in with one of your recovery codes. Tell an admin too, and call another on-call professional if you are on duty.', recover: true }); // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
    if (g.limited) return fail(429, { message: 'Too many codes tried. Wait five minutes and sign in again.' });
    const res = g.result;
    if (!res.ok) return fail(400, { message: 'That code did not match, or it was already used. Wait for the next one and try again.' });
    cookies.delete('mcsa_mfa', { path: '/' });
    setSessionCookie(cookies, res.sessionId, p.handle);
    throw redirect(303, '/signin/next');
  }
};
