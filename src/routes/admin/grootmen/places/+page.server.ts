import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { caseloads, CEILING, setPlaces, waitingSince } from '$lib/server/grootman-places';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** GM-41 (F382). Admins only; everyone listed has the read in his own log. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); const me = admin(locals), base = { most: CEILING, saved: url.searchParams.has('saved') };
  try { return { ...base, down: false, men: await caseloads(me), waiting: await waitingSince() }; } catch { return { ...base, down: true, men: [], waiting: { men: 0, since: null } }; }
};
const Form = z.object({ grootman: z.string().trim().min(1).max(60), places: z.coerce.number() });
const SAY = { same: 'He has that number already. Nothing changed.', gone: 'He is not a grootman any more. Nothing changed.', bad_number: `Pick a number from 1 to ${CEILING}. Nothing changed.` };
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = admin(locals), p = Form.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: SAY.bad_number });
    let r; try { r = await setPlaces(me, p.data.grootman, p.data.places); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list to see if it went through.' }); }
    if (r !== 'ok') return fail(r === 'bad_number' ? 400 : 409, { message: SAY[r] }); throw redirect(303, '/admin/grootmen/places?saved');
  }
};
