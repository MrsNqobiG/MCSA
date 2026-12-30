import { error, fail, redirect } from '@sveltejs/kit';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';
import { LANGUAGES, MOST, PROVINCES, saveMine, type Listing } from '$lib/server/partners';
import { Fields, fields, partnerHere, signedIn } from '$lib/server/partner-form';
import { DOWN, NO } from '$lib/partner-says';

// plain page: the app's own code is not loaded here
export const csr = false;
/** N123 (F268): what men will read, in his own words. Only while it is his to change. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const p = await partnerHere(signedIn(locals, '/partner/listing')), base = { most: MOST, languages: LANGUAGES, provinces: PROVINCES };
  if (!p) throw error(404, 'This page is for community partners.'); if (p === 'down') return { ...base, p: null };
  if (p.status !== 'draft' && p.status !== 'returned') throw redirect(303, '/partner'); return { ...base, p };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const id = signedIn(locals, '/partner/listing'), p = Fields.safeParse(fields(await request.formData())); if (!p.success) return fail(400, { message: NO.moved }); const { version, ...l }: { version: number } & Listing = p.data; let r;
    if (await limited(`partner:${id}`, 60, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved, and your words are still here. Try again in an hour.', kept: l });
    try { r = await saveMine(id, version, l); } catch { return fail(503, { message: DOWN, kept: l }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NO[r.reason], kept: l }); throw redirect(303, '/partner?did=saved');
  }
};
