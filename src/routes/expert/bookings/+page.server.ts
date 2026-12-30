import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { sessionsNow } from '$lib/server/before-session';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MODES, availability, callOffBooking, decideBooking, expertCalendar, offerTime, sayNotMet, type DeskBooking, type Mode } from '$lib/server/bookings';
import { ASK, askDetails, askedOn } from '$lib/server/detail-asks';
import { openableBookings } from '$lib/server/share-details';
import { limited } from '$lib/server/ratelimit';
import { recordStaffRead } from '$lib/server/staff-read';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N46 Bookings list, PR-22, PR-23 in part (F163). His own sessions only: handles, times and how they talk, never why. Every man on it has the read in his own log. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), asked = url.searchParams.get('mode'), mode = (MODES as readonly string[]).includes(asked ?? '') ? (asked as Mode) : null;
  try {
    const c = await expertCalendar(me.accountId, mode);
    await recordStaffRead(me, [...c.requests, ...c.upcoming, ...c.past].map((b) => b.memberId), 'booking');
    const open = await openableBookings(me.accountId).catch(() => new Set<string>());
    const k = await askedOn(me.accountId).catch(() => null); // F445: null: we can't tell, so asking is not offered
    const free = c.requests.some((b) => !b.offered) ? await availability(me.handle).catch(() => null) : null; // his own open times, to put one forward
    const days = free?.ok ? free.days.map((d) => ({ label: `${d.dow} ${d.d}`, times: d.times.filter((t) => !t.off).map(({ time, at }) => ({ time, at })) })).filter((d) => d.times.length) : [];
    const row = ({ memberId, createdAt: _c, startsAt, ...b }: DeskBooking) => ({ ...b, startsAt: startsAt?.toISOString() ?? null, shared: open.has(b.id), asked: k?.asked.get(b.id)?.toISOString() ?? null, canAsk: !!k && b.status === 'confirmed' && !open.has(b.id) && !k.asked.has(b.id) && !k.open.has(memberId) });
    const now = (await sessionsNow(me.accountId)).map(({ man: _n, ...n }) => n); // F363
    return { down: false, why: ASK.why as Record<string, string>, now, mode, modes: MODES, days, requests: c.requests.map(row), upcoming: c.upcoming.map(row), past: c.past.map(row) };
  } catch { return { down: true, why: {} as Record<string, string>, now: [], mode, modes: MODES, days: [], requests: [], upcoming: [], past: [] }; }
};

const OFFER: Record<string, string> = {
  paused: 'You are paused, so you can\'t offer a time. Nothing changed.', bad_slot: 'Pick a time from the list. Nothing changed.', slot_taken: 'That time has just been taken. Nothing changed. Pick another.',
  moved: 'The time changed since you opened this page. Look at the new time below, then decide.', not_yours_or_decided: 'That was already answered or cancelled. The list below is up to date.'
};
const Offer = z.object({ id: z.uuid(), at: z.iso.datetime().or(z.literal('')), offer: z.iso.datetime() });
const Act = z.object({ id: z.uuid(), at: z.iso.datetime().or(z.literal('')), what: z.enum(['confirmed', 'declined', 'off', 'not_met', 'met']) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData();
    if (f.get('what') === 'offer') {
      const o = Offer.safeParse({ id: f.get('id'), at: f.get('at'), offer: f.get('offer') });
      if (!o.success) return fail(400, { message: OFFER.bad_slot, ok: false });
      try {
        const r = await offerTime(me.accountId, o.data.id, o.data.at || null, o.data.offer);
        return r.ok ? { ok: true, message: 'Offered. He is told. It is not booked until he says yes.' } : fail(409, { ok: false, message: OFFER[r.reason] });
      } catch { return fail(503, { ok: false, message: 'MCSA could not save that. Look at the list below before you try again.' }); }
    }
    if (f.get('what') === 'ask') {
      const id = z.uuid().safeParse(f.get('id'));
      if (!id.success) return fail(400, { message: 'That did not work. Nobody was asked. Try again.', ok: false });
      if (await limited(`details-ask:${me.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { ok: false, message: 'That was a lot at once. Nobody was asked. Try again in an hour.' });
      try {
        const r = await askDetails(me.accountId, id.data, String(f.get('why') ?? ''));
        return r.ok ? { ok: true, message: 'Asked. He can say yes, share less, or say no. His booking stays the same.' } : fail(r.reason === 'why' ? 400 : 409, { ok: false, message: { why: 'Pick a reason. Nobody was asked.', none: 'That booking is not confirmed any more. Nobody was asked.', not_now: 'You can\'t ask him now: you asked already, or he shares it. The list below is up to date.' }[r.reason] });
      } catch { return fail(503, { ok: false, message: 'MCSA could not save that. Look at the list below before you try again.' }); }
    }
    const p = Act.safeParse({ id: f.get('id'), at: f.get('at'), what: f.get('what') });
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed. Try again.', ok: false });
    const { id, at, what } = p.data;
    try {
      if (what === 'not_met' || what === 'met') {
        const s = await sayNotMet(me.accountId, id, what === 'not_met');
        return s.ok ? { ok: true, message: what === 'not_met' ? 'Written down. He is told, and that nothing is held against him.' : 'Changed. It counts as a session again.' } : fail(409, { ok: false, message: 'That can\'t be changed now. The list below is up to date.' });
      }
      const r = what === 'off' ? await callOffBooking(me.accountId, id, at || new Date(0).toISOString()) : await decideBooking(me.accountId, id, what, at || null);
      if (r.ok) return { ok: true, message: what === 'confirmed' ? 'Confirmed. He is told.' : 'He is told that this time can\'t happen, and that he can pick another.' };
      return fail(409, { ok: false, message: r.reason === 'moved' ? 'The time changed since you opened this page. Look at the new time below, then decide.' : r.reason === 'started' ? 'That session has started, so it can\'t be called off here.' : 'That was already decided or cancelled. The list below is up to date.' });
    } catch { return fail(503, { ok: false, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
