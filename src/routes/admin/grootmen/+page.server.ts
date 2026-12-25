import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { restingGrootmen } from '$lib/server/grootman-break';

/** GM-45, the first part (F148): which men have nobody walking with them. Admins only; everyone named has the read in his own log. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { resting: await restingGrootmen(me) };
};
