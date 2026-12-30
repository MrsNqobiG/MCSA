import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { approve, LANGUAGES, letBack, MOST, one, PROVINCES, reopenTyped, saveTyped, stop, type Partner } from '$lib/server/partners';
import { partnerEvents } from '$lib/server/events';
import { listingFrom } from '$lib/server/partner-form';
import { DOWN, NO } from '$lib/partner-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** CP-01, CP-02 (F268): one partner. Admins only. Which account it is, is not told here either. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), base = { most: MOST, languages: LANGUAGES, provinces: PROVINCES, did: url.searchParams.get('did') }; let p: Partner | null;
  try { p = await one(me, params.id); } catch { return { ...base, p: null, events: 0 }; } if (!p) throw error(404, 'This partner is not here any more. The account may be deleted.');
  return { ...base, p, events: await partnerEvents(p.id).then((e) => e.length, () => 0) };
};
const text = z.string().max(5000).catch(''), Yes = z.object({ version: z.coerce.number().int().catch(-1), who: text, checked: text, agreed: z.literal('yes').optional().catch(undefined) }), Note = z.object({ note: text });
const to = (id: string, did: string) => redirect(303, `/admin/partners/${id}?did=${did}`);
export const actions: Actions = {
  save: async ({ locals, params, request }) => {
    const me = admin(locals), { version, l } = listingFrom(await request.formData()); let r; try { r = await saveTyped(me, params.id, version, l); } catch { return fail(503, { message: DOWN, kept: l }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept: l }); throw to(params.id, 'saved');
  },
  yes: async ({ locals, params, request }) => {
    const me = admin(locals), f = Yes.parse(Object.fromEntries(await request.formData())), how = { who: f.who, checked: f.checked }; let r; try { r = await approve(me, params.id, f.version, { who: f.who, body: f.checked, agreed: !!f.agreed }); } catch { return fail(503, { message: DOWN, how }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: r.reason === 'not_ready' ? 'Something is still missing: a part of the listing, or the tick that the partner agreed. Nothing changed.' : NO[r.reason], how }); throw to(params.id, 'live');
  },
  stop: async ({ locals, params, request }) => {
    const me = admin(locals), { note } = Note.parse(Object.fromEntries(await request.formData())); let r; try { r = await stop(me, params.id, note); } catch { return fail(503, { message: DOWN, note }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], note }); throw to(params.id, 'stopped');
  },
  open: async ({ locals, params }) => {
    const me = admin(locals); let ok; try { ok = (await reopenTyped(me, params.id)) || (await letBack(me, params.id)); } catch { return fail(503, { message: DOWN }); } if (!ok) return fail(409, { message: NO.moved }); throw to(params.id, 'open');
  }
};
