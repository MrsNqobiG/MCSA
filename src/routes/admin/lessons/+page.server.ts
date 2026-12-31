import type { PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff } from '$lib/server/authz';
import { STAFF_LESSONS, forAdmin } from '$lib/server/pro-lessons';

// plain page: the app's own code is not loaded here
export const csr = false;
/** AD-10 (F245). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = requireStaff(locals, ['admin'], 'admin role'), did = url.searchParams.get('did'), pages = pagesOf(url);
  try {
    const all = await forAdmin(me, STAFF_LESSONS * pages + 1), [waiting, live, partners] = [all.waiting, all.live, all.partners].map((l) => cut(l, pages, STAFF_LESSONS));
    return { did, down: false, waiting: waiting.rows, live: live.rows, partners: partners.rows, more: { waiting: waiting.next, live: live.next, partners: partners.next } };
  } catch { return { did, down: true, waiting: [], live: [], partners: [], more: { waiting: null, live: null, partners: null } }; }
};
