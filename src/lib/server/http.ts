import type { Cookies } from '@sveltejs/kit';

/** Session cookie: httpOnly, Secure, SameSite — never browser storage (CLAUDE.md §4). */
export function setSessionCookie(cookies: Cookies, sessionId: string) {
  cookies.set('mcsa_session', sessionId, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 12 });
}

// L95: the rate limiter moved to ./ratelimit.ts (shared across processes, keys hashed, a per-process fall-back).
