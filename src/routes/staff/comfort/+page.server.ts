import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';

// plain page: the app's own code is not loaded here
export const csr = false;
/** X-37 (F224). Links to what each role can set. Nothing is asked and nothing is written down. */
export const load: PageServerLoad = ({ locals }) => {
  const me = requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role', { learning: true });
  return { alerts: me.role !== 'moderator', desk: me.role === 'expert' ? '/expert' : me.role === 'moderator' ? '/moderate' : '/admin' };
};
