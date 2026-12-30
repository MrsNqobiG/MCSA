import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { AHEAD, LONG, SOON, WHAT, endWork, planWork, work, type What } from '$lib/server/planned-work';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** N84 (F444), the admin's side. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { whats: WHAT as Record<string, string>, soon: SOON, now: new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 16), did: url.searchParams.get('did') };
  try { return { ...base, down: false, all: await work(me) }; } catch { return { ...base, down: true, all: [] }; }
};
const SAY = { bad_time: `Pick a time that is not over, at most ${AHEAD} days ahead, of a quarter of an hour to ${LONG} hours. Nothing was saved.`, there: 'Other work is planned in those hours. Take that off first, or pick other hours. Nothing was saved.' }, DOWN = 'MCSA could not save that. Nothing changed. Try again.';
const New = z.object({ what: z.enum(Object.keys(WHAT) as [What, ...What[]]), from: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/), hours: z.coerce.number() });
export const actions: Actions = {
  add: async ({ locals, request }) => {
    const me = admin(locals), kept = Object.fromEntries([...(await request.formData())].map(([k, v]) => [k, String(v).slice(0, 60)])) as Record<string, string>, p = New.safeParse(kept);
    if (!p.success) return fail(400, { message: SAY.bad_time, kept });
    let r; try { r = await planWork(me, p.data.what, new Date(p.data.from + ':00+02:00'), p.data.hours); } catch { return fail(503, { message: DOWN, kept }); }
    if (r !== 'ok') return fail(r === 'there' ? 409 : 400, { message: SAY[r], kept });
    throw redirect(303, '/admin/maintenance?did=add');
  },
  end: async ({ locals, request }) => {
    const me = admin(locals), id = z.uuid().safeParse((await request.formData()).get('id')), kept = {} as Record<string, string>;
    let r; try { r = id.success ? await endWork(me, id.data) : null; } catch { return fail(503, { message: DOWN, kept }); }
    if (!r) return fail(409, { message: 'That work is over or was taken off already. Nothing changed.', kept });
    throw redirect(303, '/admin/maintenance?did=' + r);
  }
};
