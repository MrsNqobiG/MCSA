import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { LOG_PAGE, requestLog } from '$lib/server/research-requests';
import { register } from '$lib/server/studies';

// plain page: the app's own code is not loaded here
export const csr = false;
/** RS-01 (F376). Admins only. Read only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = requireStaff(locals, ['admin'], 'admin role'), p = url.searchParams.get('page') ?? '', page = /^[1-9]\d{0,4}$/.test(p) ? Number(p) : 1, base = { page, size: LOG_PAGE };
  try { const [log, all] = await Promise.all([requestLog(me, page), register(me)]); return { ...base, log, studies: { draft: all.filter((s) => s.status === 'draft').length, open: all.filter((s) => s.status === 'open').length, closed: all.filter((s) => s.status === 'closed').length } }; } catch { return { ...base, log: null, studies: null }; }
};
