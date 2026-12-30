import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { PAGE, releases } from '$lib/server/releases';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N68 (F366). Admins only. Read only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const me = requireStaff(locals, ['admin'], 'admin role'), p = url.searchParams.get('page') ?? '', page = /^[1-9]\d{0,4}$/.test(p) ? Number(p) : 1;
  try { return { down: false, page, size: PAGE, ...(await releases(me, page)) }; } catch { return { down: true, page, size: PAGE, waiting: [], decided: [], total: 0 }; }
};
