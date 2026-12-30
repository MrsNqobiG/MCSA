import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { GROUPS, clinicalStatus } from '$lib/server/clinical-status';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N71 (F229). Admins only; no personal data. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ['admin'], 'admin role');
  const sets = clinicalStatus();
  return { groups: GROUPS.map((g) => ({ ...g, sets: sets.filter((s) => s.group === g.id) })), of: sets.length, signed: sets.filter((s) => s.state === 'signed').length };
};
