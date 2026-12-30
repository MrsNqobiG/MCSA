import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { forAdmin, LINK_DAYS, makeLink, MOST, takeBackLink, typeIn } from '$lib/server/partners';
import { DOWN, NO } from '$lib/partner-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** CP-01, CP-02 (F268). Admins only. A link is shown once, in the answer to the press that made it: it is not kept anywhere it could be read again. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), base = { most: MOST, days: LINK_DAYS, back: url.searchParams.has('back') };
  try { return { ...base, all: await forAdmin(me) }; } catch { return { ...base, all: null }; }
};
const Name = z.object({ name: z.string().max(5000).catch('') }), Id = z.object({ id: z.string().max(80).catch('') });
export const actions: Actions = {
  link: async ({ locals, request, url }) => {
    const me = admin(locals), { name } = Name.parse(Object.fromEntries(await request.formData())); let r;
    try { r = await makeLink(me, name); } catch { return fail(503, { name, message: 'MCSA could not save that. If a new link is in the list below, close it and make another.' }); }
    return r.ok ? { link: `${url.origin}/partner/join/${r.code}` } : fail(400, { name, message: NO[r.reason] });
  },
  type: async ({ locals, request }) => {
    const me = admin(locals), { name } = Name.parse(Object.fromEntries(await request.formData())); let r;
    try { r = await typeIn(me, name); } catch { return fail(503, { name, message: DOWN }); } if (!r.ok) return fail(400, { name, message: NO[r.reason] }); throw redirect(303, `/admin/partners/${r.id}`);
  },
  back: async ({ locals, request }) => {
    const me = admin(locals), { id } = Id.parse(Object.fromEntries(await request.formData())); let ok; try { ok = await takeBackLink(me, id); } catch { return fail(503, { message: DOWN }); }
    if (!ok) return fail(409, { message: 'That link is closed already. Nothing changed.' }); throw redirect(303, '/admin/partners?back');
  }
};
