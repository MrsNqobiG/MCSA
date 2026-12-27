import type { Cookies } from '@sveltejs/kit';
import { nameOnPhone, SIGN_IN_SECONDS } from './named';

/** Session cookie: httpOnly, Secure, SameSite — never browser storage (CLAUDE.md §4). F283: the same answer says whose phone this is now, so there
 *  is no moment in which he is signed in and the phone still shows the last man's journal. Only called once a sign-in is complete, so after any second step. */
export function setSessionCookie(cookies: Cookies, sessionId: string, handle: string) {
  cookies.set('mcsa_session', sessionId, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SIGN_IN_SECONDS });
  nameOnPhone(cookies, handle);
}

// L95: the rate limiter moved to ./ratelimit.ts (shared across processes, keys hashed, a per-process fall-back).
