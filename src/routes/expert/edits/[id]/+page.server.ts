import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { sentToMe } from '$lib/server/edit-asks';
import { recordStaffRead } from '$lib/server/staff-read';

// plain page: the app's own code is not loaded here
export const csr = false;
/** PR-32 (F227). Each time he opens it, the man whose post it was has the read in his own log. No record, no page. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try {
    const got = await sentToMe(me.accountId, params.id); if (!got) return { down: false, got: null };
    const { author, ...shown } = got; await recordStaffRead(me, [author], 'edit_history');
    return { down: false, got: shown };
  } catch { return { down: true, got: null }; }
};
