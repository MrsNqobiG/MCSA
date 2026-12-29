import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { WHAT, workNow } from '$lib/server/planned-work';
import { staffStatus } from '$lib/server/staff-status';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-06, X-24 (F220). Counts and states only, the same for every role, so nothing needs a reason typed first. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert', 'moderator', 'admin'], 'a staff role');
  return { role: me.role, whats: WHAT as Record<string, string>, at: new Date().toISOString(), checks: await staffStatus(), work: await workNow().catch(() => null) };
};
