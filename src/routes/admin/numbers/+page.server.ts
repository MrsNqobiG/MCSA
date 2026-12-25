import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { RESULTS, lineList, mayRecord } from '$lib/server/number-checks';

export const csr = false;

/** AD-08 — every help line, and the last time a person checked it. Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { lines: await lineList(), results: RESULTS, may: mayRecord(me.role), saved: url.searchParams.has('saved') };
};
