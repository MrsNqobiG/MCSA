import type { Cookies } from '@sveltejs/kit';

/** Session cookie: httpOnly, Secure, SameSite — never browser storage (CLAUDE.md §4). */
export function setSessionCookie(cookies: Cookies, sessionId: string) {
  cookies.set('mcsa_session', sessionId, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 12 });
}

/** Tiny per-process limiter for auth/write endpoints. NEVER applied to the crisis path. */
const buckets = new Map<string, { n: number; reset: number }>();
export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) { buckets.set(key, { n: 1, reset: now + windowMs }); return false; }
  b.n++;
  return b.n > max;
}

/** L51: read a bucket WITHOUT counting — for limits on failures, where only a failed attempt is counted (via `limited`). */
export function overLimit(key: string, max: number): boolean {
  const b = buckets.get(key);
  return !!b && Date.now() <= b.reset && b.n >= max;
}
