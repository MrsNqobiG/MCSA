import { createHash } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';

/** F37: whose journal and goals this phone may show from now on (private-store.js reads it, and takes it out). A short hash, not his handle.
 *  Set with every new session (setSessionCookie, http.ts), and again at /signin/next. */
/** how long a sign-in lasts at most */
export const SIGN_IN_SECONDS = 60 * 60 * 12;
export const nameOnPhone = (cookies: Cookies, handle: string) => {
  const tag = createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
  // F310: the second one says only "he has just come in", until the phone has written that down itself or he is signed out (offline-queue.js)
  // and never longer than the sign-in itself can last. A page reads both itself: with no signal there is no server to ask, so they can't be httpOnly
  for (const [name, maxAge] of [['mcsa_named', 60 * 60 * 24 * 30], ['mcsa_here', SIGN_IN_SECONDS]] as const) cookies.set(name, tag, { path: '/', httpOnly: false, secure: true, sameSite: 'strict', maxAge });
};
