import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import table from '../../../../config/staff-doors.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;

/** AD-01 (F187). What each role can open. No person's data; tests/tier1/staff-doors.test.ts holds the table to the app. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { kinds: table.kinds.map(({ name, men, expert, moderator, admin, note }) => ({ name, men, note, cells: { expert, moderator, admin } })), missing: table.notInTheApp };
};
