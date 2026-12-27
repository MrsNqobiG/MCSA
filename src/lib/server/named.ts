import { createHash } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';

/** F37: whose journal and goals this phone may show from now on (private-store.js reads it, and takes it out). A short hash, not his handle.
 *  Set wherever he comes back in on this phone: after sign-in, and with a recovery code (L795). */
export const nameOnPhone = (cookies: Cookies, handle: string) => {
  // N4: he has just proved who he is, so a phone PIN is not asked for on this visit. It says nothing else, and static/theme-boot.js takes it out
  cookies.set('mcsa_in', '1', { path: '/', httpOnly: false, secure: true, sameSite: 'strict', maxAge: 120 });
  cookies.set('mcsa_named', createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16), { path: '/', httpOnly: false, secure: true, sameSite: 'strict', maxAge: 60 * 60 * 24 * 30 });
};
