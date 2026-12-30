import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { ralliesWaiting } from '$lib/server/rally';
import { pin, pinsOf, unpin } from '$lib/server/fireside-community';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const LOST = 'MCSA could not save that. Look at the list to see if it went through.';
const NO = { forbidden: 'You can pin only in an open Fireside.', bad_pin: 'Give it a name of up to 120 letters. A link starts with http:// or https://.', not_found: 'That is not there any more.', too_many_pins: 'This Fireside has all the pins it can hold. Its moderator can take one off.' };

/** PR-40 (F261). */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), did = url.searchParams.get('did');
  try {
    const [waiting, pins] = await Promise.all([ralliesWaiting(me.accountId), pinsOf(me.accountId)]);
    return { did, down: false, waiting, ...pins };
  } catch {
    return { did, down: true, waiting: [], rooms: [], mine: [] };
  }
};

const Pin = z.object({ room: z.string('Pick a Fireside.').min(1, 'Pick a Fireside.').max(80), title: z.string(NO.bad_pin).trim().min(1, NO.bad_pin).max(120, NO.bad_pin).refine((t) => !/(?:\d[\s()+-]*){7}/.test(t), 'That looks like a phone number. Pin a name or a link: the help numbers are checked by a person first.'), url: z.string().trim().max(500, 'That link is too long.').default('') });
export const actions: Actions = {
  pin: async ({ locals, request }) => {
    const me = expert(locals), f = Object.fromEntries(await request.formData()), p = Pin.safeParse(f);
    const typed = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).slice(0, 500)])) as Record<string, string>;
    if (!p.success) return fail(400, { typed, message: `${p.error.issues[0].message} Nothing was pinned.` });
    let r;
    try { r = await pin(me, p.data.room, { title: p.data.title, url: p.data.url }); } catch { return fail(503, { typed, message: LOST }); }
    if (!r.ok) return fail(400, { typed, message: `${NO[r.reason]} Nothing was pinned.` });
    throw redirect(303, '/expert/rallies?did=pinned');
  },
  unpin: async ({ locals, request }) => {
    const me = expert(locals), p = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: NO.not_found });
    let r;
    try { r = await unpin(me, p.data.id); } catch { return fail(503, { message: LOST }); }
    if (!r.ok) return fail(409, { message: NO[r.reason] });
    throw redirect(303, '/expert/rallies?did=off');
  }
};
