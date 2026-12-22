import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { sessionsDesk } from '$lib/server/booking-followups';

/** F21: requests no professional answered in 48 hours (HP-26), and answers in full groups of ten (HP-29, HP-31). Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return sessionsDesk(me.accountId);
};
