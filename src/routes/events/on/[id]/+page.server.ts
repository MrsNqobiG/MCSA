import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { oneEvent, setComing } from '$lib/server/events';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here
export const csr = false;
const known = (id: string) => z.uuid().safeParse(id).success;

/** N12 (F173): one event. Anyone may read it; saying "I'm coming" needs his account. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  let e = null;
  if (known(params.id)) try { e = await oneEvent(locals.session?.accountId ?? null, params.id); } catch { return { state: 'down' as const, e: null, over: false, signedIn: !!locals.session, saved: false }; }
  if (!e) throw error(404, 'That event is not here.');
  return { state: 'ok' as const, e, over: Date.parse(e.to) < Date.now(), signedIn: !!locals.session, saved: url.searchParams.has('saved') };
};
const Form = z.object({ coming: z.enum(['yes', 'no']) });
export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    if (!locals.session) return fail(401, { message: 'Sign in first. Nothing was saved.' });
    const p = Form.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success || !known(params.id)) return fail(400, { message: 'That did not work. Nothing was saved.' });
    if (await limited(`coming:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.' });
    let ok; try { ok = await setComing(locals.session.accountId, params.id, p.data.coming === 'yes'); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!ok) return fail(409, { message: 'This event is over or called off. Nothing was saved.' });
    throw redirect(303, `/events/on/${params.id}?saved`);
  }
};
