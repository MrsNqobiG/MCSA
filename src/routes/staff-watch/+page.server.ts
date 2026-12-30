import { requireStaff } from '$lib/server/authz';
import { acts, marks } from '$lib/server/staff-watch';
import type { PageServerLoad } from './$types';

/** MD-21 (L1149): the same page for every staff role. No personal data. */
export const load: PageServerLoad = ({ locals }) => {
  requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role');
  return { acts, marks };
};
