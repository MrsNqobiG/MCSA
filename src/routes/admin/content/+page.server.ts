import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { contentList, KINDS, PAGE, STAGES } from '$lib/server/content-list';
import { awardNames } from '$lib/server/crew-huddles';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N70 (F373). Admins only. Read only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = requireStaff(locals, ['admin'], 'admin role'), q = url.searchParams, stage = STAGES.find((s) => s === q.get('stage')) ?? 'admin', kind = KINDS.find((k) => k === q.get('kind')) ?? null, p = q.get('page') ?? '', page = /^[1-9]\d{0,4}$/.test(p) ? Number(p) : 1, base = { stage, kind, page, size: PAGE };
  try { const [c, names] = await Promise.all([contentList(me, stage, kind, page), awardNames(me)]); return { ...base, c, names: names.filter((n) => n.ok === null).length }; } catch { return { ...base, c: null, names: 0 }; }
};
