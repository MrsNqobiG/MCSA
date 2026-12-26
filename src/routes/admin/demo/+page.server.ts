import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { PATHS, demo, walked } from '$lib/server/demo-controls';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** AD-16 (F244). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { paths: PATHS, did: PATHS.find((p) => p.id === url.searchParams.get('did'))?.name ?? null };
  try { return { ...base, demo: await demo(me) }; } catch { return { ...base, demo: null }; }
};
const Walk = z.object({ path: z.string().max(20), how: z.union([z.literal('well'), z.coerce.number().int()]) });
export const actions: Actions = {
  walked: async ({ locals, request }) => {
    const me = admin(locals), p = Walk.safeParse(Object.fromEntries(await request.formData())); let ok;
    try { ok = p.success && (await walked(me, p.data.path, p.data.how === 'well' ? null : p.data.how)); } catch { return fail(503, { message: 'MCSA could not save that. Look at the path to see if it went through.' }); }
    if (!p.success || !ok) return fail(400, { message: 'Pick how it went. Nothing was saved.' });
    throw redirect(303, `/admin/demo?did=${p.data.path}`);
  }
};
