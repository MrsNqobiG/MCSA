import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { forAdmin } from '$lib/server/pro-lessons';

// plain page: the app's own code is not loaded here
export const csr = false;
/** AD-10 (F245). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = requireStaff(locals, ['admin'], 'admin role'), did = url.searchParams.get('did');
  try { return { did, down: false, ...(await forAdmin(me)) }; } catch { return { did, down: true, waiting: [], live: [], partners: [] }; }
};
