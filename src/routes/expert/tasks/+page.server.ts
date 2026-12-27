import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { PRO_TASKS, taskDesk } from '$lib/server/pro-task';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** PR-50 (F360): the men in his care, and what each has from him. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { const men = await taskDesk(me.accountId); await recordStaffRead(me, men.map((m) => m.man), 'booking'); return { down: false, days: PRO_TASKS.careDays, men }; } catch { return { down: true, days: PRO_TASKS.careDays, men: [] }; }
};
