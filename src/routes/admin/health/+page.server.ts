import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { systemHealth } from '$lib/server/system-health';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N67 (F225). Admins only. Counts and times only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ['admin'], 'admin role');
  const at = new Date().toISOString();
  try { return { at, h: await systemHealth() }; } catch { return { at, h: null }; }
};
