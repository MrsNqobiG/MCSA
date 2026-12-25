import type { PageServerLoad } from './$types';
import { auditEvent } from '$lib/server/audit';
import { requireStaff } from '$lib/server/authz';
import { saidYes } from '$lib/server/staff-choices';

// plain page: the app's own code is not loaded here
export const csr = false;
/** F223. Only the people who say yes today. How many did not is never counted here. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['admin'], 'admin role');
  try { const people = await saidYes('pilot_contact'); await auditEvent(me.accountId, 'admin.pilot_viewed', {}); return { people }; } catch { return { people: null }; }
};
