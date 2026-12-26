import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { myRecheck, RECHECK_MONTHS } from '$lib/server/staff-access';

export const csr = false;
/** PR-05 (F253): a professional's own registration check. His own only, and nothing here changes it. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { return { months: RECHECK_MONTHS, down: false, c: await myRecheck(me.accountId) }; } catch { return { months: RECHECK_MONTHS, down: true, c: null }; }
};
