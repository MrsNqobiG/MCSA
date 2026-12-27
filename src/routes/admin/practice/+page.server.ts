import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { practiceLog } from '$lib/server/practice';
import { STEPS } from '../../expert/practice/steps';

export const csr = false;

/** PR-19 — who practised, when and how far. Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'private, no-store' });
  return { runs: await practiceLog(), of: STEPS.length };
};
