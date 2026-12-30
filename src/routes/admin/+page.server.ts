import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { waits } from '$lib/server/admin-cockpit';
import { decryptMonitor } from '$lib/server/decrypt-guard';
import { statusLine } from '$lib/server/staff-status';

/** N62 (L432, F234) — the admin's first page. Counts and states only, never a man's words. A count that fails does not take the page away. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const [waiting, status] = await Promise.all([waits(async () => (await decryptMonitor()).held.length), statusLine()]);
  return { waiting, status };
};
