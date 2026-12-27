import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { ABOUT_APP, ABOUT_YOU, type Watch } from '$lib/server/staff-watch';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-21 (F165). The same page for all staff; nothing personal is on it. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role', { learning: true });
  const plain = ({ name, reads, when, then }: Watch) => ({ name, reads, when, then });
  return { you: ABOUT_YOU.map(plain), app: ABOUT_APP.map(plain) };
};
