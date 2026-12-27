import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { recordStaffRead } from '$lib/server/staff-read';
import { sharedWith } from '$lib/server/tool-share';

export const csr = false;
/** PR-52 (F364): the men who sent him a count. No number is opened here. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { const s = await sharedWith(me.accountId); await recordStaffRead(me, s.map((x) => x.man), 'booking'); return { down: false, sent: s.map(({ id, handle, at }) => ({ id, handle, at })) }; } catch { return { down: true, sent: [] }; }
};
