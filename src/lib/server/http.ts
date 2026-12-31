import type { Cookies } from '@sveltejs/kit';
import { nameOnPhone, SIGN_IN_SECONDS } from './named';

/** Session cookie: httpOnly, Secure, SameSite — never browser storage (CLAUDE.md §4). F283: the same answer says whose phone this is now, so there
 *  is no moment in which he is signed in and the phone still shows the last man's journal. Only called once a sign-in is complete, so after any second step. */
export function setSessionCookie(cookies: Cookies, sessionId: string, handle: string) {
  cookies.set('mcsa_session', sessionId, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SIGN_IN_SECONDS });
  nameOnPhone(cookies, handle);
}

// L95: the rate limiter moved to ./ratelimit.ts (shared across processes, keys hashed, a per-process fall-back).

/** F487: how much of a long list he has opened. Each "Show older" asks for one page more, and gets it with all before it, so nothing moves or shows twice. */
export const pagesOf = (url: URL): number => Math.min(Math.max(Math.trunc(Number(url.searchParams.get('pages'))) || 1, 1), 100);
/** F506: the rows to show, and the page to ask for next if there are more. Read one row more than `pages * size`. */
export const cut = <T>(rows: T[], pages: number, size: number): { rows: T[]; next: number | null } => ({ rows: rows.slice(0, pages * size), next: rows.length > pages * size && pages < 100 ? pages + 1 : null });
