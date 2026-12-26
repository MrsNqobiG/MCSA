import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { myThanks } from '$lib/server/staff-thanks';

// plain page: the app's own code is not loaded here
export const csr = false;
/** PR-44 (F247). His own only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { return { got: await myThanks(me) }; } catch { return { got: null }; }
};
