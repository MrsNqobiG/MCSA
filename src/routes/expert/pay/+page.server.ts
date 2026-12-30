import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { myTallies, PAY_MONTHS } from '$lib/server/pro-pay';

export const csr = false;
/** N51 (F351): his own counts only. Nothing is paid yet, and the page says so first. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { return { most: PAY_MONTHS, months: await myTallies(me.accountId) }; } catch { return { most: PAY_MONTHS, months: null }; }
};
