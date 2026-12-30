import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { PROVINCES } from '$lib/server/profile-details';
import { AHEAD, HEARD, LONG, addCut, cuts, takeOffCut, wanted, type Heard } from '$lib/server/power-cuts';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** AD-15 (F243). Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), base = { provinces: PROVINCES as string[], heard: HEARD as Record<string, string>, wanted, now: new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 16), did: url.searchParams.get('did') };
  try { return { ...base, down: false, all: await cuts(me) }; } catch { return { ...base, down: true, all: [] }; }
};
const SAY = { bad_time: `Pick a cut that is not over, at most ${AHEAD} days ahead, of half an hour to ${LONG} hours. Nothing was saved.`, bad_place: 'Pick a province from the list. Nothing was saved.', there: 'That cut is on the list already.' }, DOWN = 'MCSA could not save that. Look at the list to see if it went through.';
const New = z.object({ where: z.string().max(40), from: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/), hours: z.coerce.number(), heard: z.enum(Object.keys(HEARD) as [Heard, ...Heard[]]) });
export const actions: Actions = {
  add: async ({ locals, request }) => {
    const me = admin(locals), kept = Object.fromEntries([...(await request.formData())].map(([k, v]) => [k, String(v).slice(0, 60)])) as Record<string, string>, p = New.safeParse(kept); if (!p.success) return fail(400, { message: SAY.bad_time, kept });
    let r; try { r = await addCut(me, p.data.where === 'all' ? null : p.data.where, new Date(p.data.from + ':00+02:00'), p.data.hours, p.data.heard); } catch { return fail(503, { message: DOWN, kept }); }
    if (r !== 'ok') return fail(r === 'there' ? 409 : 400, { message: SAY[r], kept });
    throw redirect(303, '/admin/power-cuts?did=add');
  },
  off: async ({ locals, request }) => {
    const me = admin(locals), id = z.uuid().safeParse((await request.formData()).get('id')), kept = {} as Record<string, string>; let ok; try { ok = id.success && (await takeOffCut(me, id.data)); } catch { return fail(503, { message: DOWN, kept }); }
    if (!ok) return fail(409, { message: 'That cut is over or was taken off already. Nothing changed.', kept });
    throw redirect(303, '/admin/power-cuts?did=off');
  }
};
