import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MOST, STUDIES_PAGE, register, startStudy } from '$lib/server/studies';
import { cut, pagesOf } from '$lib/server/http';
import { DOWN, NO } from '$lib/study-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** RS-02 (F270). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => { setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), pages = pagesOf(url), base = { most: MOST, gone: url.searchParams.has('gone') }; try { const { rows: list, next } = cut(await register(me, undefined, STUDIES_PAGE * pages + 1), pages, STUDIES_PAGE); return { ...base, list, next }; } catch { return { ...base, list: null, next: null }; } };
const Start = z.object({ title: z.string().max(5000).catch(''), tier: z.enum(['B', 'C']) });
export const actions: Actions = { default: async ({ locals, request }) => {
  const me = admin(locals), p = Start.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: 'Choose what kind of study it is. Nothing was saved.', title: '' }); let r;
  try { r = await startStudy(me, p.data.tier, p.data.title); } catch { return fail(503, { message: DOWN, title: p.data.title }); } if (!r.ok) return fail(400, { message: NO[r.reason], title: p.data.title }); throw redirect(303, `/admin/studies/${r.id}`);
} };
