import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { cut, pagesOf } from '$lib/server/http';
import { callOffEvent, EVENT_KINDS, EVENTS_PAGE, postEvent, staffEvents, type EventKind } from '$lib/server/events';
import { listed } from '$lib/server/partners';
import { PROVINCES } from '$lib/profile-settings.js';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** N12 (F173), the staff side: post an event, call one off. Counts only, never who. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), pages = pagesOf(url), base = { pages, kinds: Object.entries(EVENT_KINDS), provinces: PROVINCES, saved: url.searchParams.get('saved') };
  try { const [all, partners] = await Promise.all([staffEvents(me.role, EVENTS_PAGE * pages + 1), listed()]), { rows: events, next } = cut(all, pages, EVENTS_PAGE); return { ...base, down: false, events, next, partners: partners.map((p) => ({ id: p.id, name: p.name })) }; } catch { return { ...base, down: true, events: [], next: null, partners: [] }; }
};
const sast = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, 'Give the day and time it starts and ends.').transform((s) => new Date(`${s}:00+02:00`)).refine((d) => !Number.isNaN(d.getTime()), 'Give the day and time it starts and ends.');
const line = (min: number, max: number, say: string) => z.string().trim().min(min, say).max(max, say);
const Post = z.object({
  kind: z.enum(Object.keys(EVENT_KINDS) as [EventKind, ...EventKind[]], 'Pick a type.'), title: line(3, 80, 'Give it a name of 3 to 80 letters.'), about: line(10, 800, 'Say what it is in 10 to 800 letters.'), host: z.string().trim().max(80, 'Say who runs it in 80 letters.').default(''), partner: z.union([z.literal(''), z.uuid()], 'Pick a partner from the list.').default(''),
  province: z.union([z.literal(''), z.enum(PROVINCES as [string, ...string[]])], 'Pick a province, or online.'), place: z.string().trim().max(160, 'The place is too long.'),
  tickets: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(300)], 'The tickets link must start with https://'), from: sast, to: sast
}).refine((e) => !e.province || e.place.length >= 3, 'Say where it is.').refine((e) => e.partner || e.host.length >= 2, 'Say who runs it.').refine((e) => e.to > e.from, 'It must end after it starts.').refine((e) => e.to.getTime() - e.from.getTime() <= 14 * 86_400_000, 'It can last 14 days at most.')
  .refine((e) => e.from.getTime() > Date.now(), 'It must start later than now.');
const Off = z.object({ id: z.uuid(), reason: z.string().trim().min(3).max(200) });
export const actions: Actions = {
  post: async ({ locals, request }) => {
    const me = admin(locals), f = Object.fromEntries(await request.formData()), p = Post.safeParse(f);
    const typed = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).slice(0, 1000)])) as Record<string, string>;
    if (!p.success) return fail(400, { typed, message: `${p.error.issues[0].message} Nothing was posted.` });
    const { province, place, tickets, partner, ...e } = p.data;
    try { await postEvent(me, { ...e, partner: partner || null, province: province || null, place: province ? place : null, tickets: tickets || null }); } catch (x) {
      if (x instanceof Error && x.message === 'partner_gone') return fail(409, { typed, message: 'That partner is not on the list any more. Nothing was posted.' });
      return fail(503, { typed, message: 'MCSA could not save that. Nothing was posted. Try again.' }); }
    throw redirect(303, '/admin/events?saved=posted');
  },
  off: async ({ locals, request }) => {
    const me = admin(locals), raw = Object.fromEntries(await request.formData()), off = { id: String(raw.id ?? ''), why: String(raw.reason ?? '').slice(0, 1000) }, p = Off.safeParse(raw); // F519: a no gives his words back
    if (!p.success) return fail(400, { off, message: 'Say why in 3 to 200 letters: the men read it. Nothing changed.' });
    let ok; try { ok = await callOffEvent(me, p.data.id, p.data.reason); } catch { return fail(503, { off, message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (!ok) return fail(409, { off, message: 'That event is over or was already called off.' });
    throw redirect(303, '/admin/events?saved=off');
  }
};
