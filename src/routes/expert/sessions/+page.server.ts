import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { availability, callOff, decideBooking, offerTime, expertBookingsWithMembers, MODES, openHours } from '$lib/server/bookings';
import { recordStaffRead } from '$lib/server/staff-read';
import type { Actions, PageServerLoad } from './$types';

/**
 * N46 Bookings list and the booking half of N45 Availability (G58). The same rows and the same decision as /expert, on a
 * page of their own and in time order. On-call, tickets and anything clinical stay on /expert.
 */
const Decide = z.object({ id: z.string().uuid(), decision: z.enum(['confirmed', 'declined']), startsAt: z.union([z.literal(''), z.iso.datetime()]) });
const Offer = z.object({ id: z.string().uuid(), startsAt: z.iso.datetime(), to: z.string().regex(/^\w{3}\|\d\d:\d\d\|[\dTZ:.-]{20,30}$/) });
const WHY: Record<string, string> = {
  moved: 'He has changed the time since you opened this page. Look at the new time, then decide.',
  slot_taken: 'You already have something at that time. Pick another.',
  bad_slot: 'That time is no longer open. Pick another.',
  started: 'The time he asked for has passed, so it can only be declined.'
};
const HOUR = 3_600_000;
const LIMIT = 50; // expertBookingsWithMembers returns at most this many
const day = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', hour12: false });

export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'no-store' }); // as on /expert: Back on a shared device never brings a man's name back
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const rows = await expertBookingsWithMembers(me.accountId);
  await recordStaffRead(me, rows.map((r) => r.memberId as string), 'booking'); // L350: he can see that his booking was read
  const now = Date.now();
  const list = rows.map((r) => {
    const at = r.startsAt ? new Date(r.startsAt).getTime() : null;
    // a row from before start times were kept has only the words he picked
    return { id: r.id as string, handle: r.memberHandle as string, mode: r.mode as string, status: r.status as string, at, startsAt: at === null ? '' : new Date(at).toISOString(), when: at === null ? `${r.day} ${r.time}` : `${day.format(at)}, ${clock.format(at)}`, offer: r.offerAt && new Date(r.offerAt).getTime() > now ? `${day.format(new Date(r.offerAt))}, ${clock.format(new Date(r.offerAt))}` : '', past: at !== null && at < now, over: at !== null && at < now - HOUR };
  }).sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity));
  const open = await availability(me.handle);
  const way = MODES.find((m) => m === url?.searchParams.get('way')) ?? '', shown = list.filter((b) => !way || b.mode === way); // N46: one way to talk at a time
  return {
    way, ways: MODES.filter((m) => list.some((b) => b.mode === m)), hidden: list.length - shown.length,
    waiting: shown.filter((b) => b.status === 'requested'),
    coming: shown.filter((b) => b.status === 'confirmed' && !b.over),
    past: shown.filter((b) => b.status === 'confirmed' && b.over).reverse(),
    full: rows.length >= LIMIT,
    hours: (await openHours(me.accountId))?.length ?? null, // N45: how many times a week he opened; null: never set
    days: open.ok ? open.days.map((d) => ({ date: d.date, label: `${d.dow} ${d.d}`, times: d.times.filter((t) => !t.off).map((t) => ({ time: t.time, to: `${d.dow}|${t.time}|${t.at}` })) })) : []
  };
};

export const actions: Actions = {
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const parsed = Decide.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Bad request.' });
    const { id, decision, startsAt } = parsed.data;
    if (decision === 'confirmed') {
      const it = (await expertBookingsWithMembers(me.accountId)).find((r) => r.id === id);
      if (it?.startsAt && new Date(it.startsAt).getTime() < Date.now()) return fail(400, { message: 'That time has passed, so it can only be declined.' });
    }
    const res = await decideBooking(me.accountId, id, decision, startsAt || null); // G78: only the time he can see on this page
    if (!res.ok && res.reason === 'moved') return fail(409, { message: 'He has changed the time since you opened this page. Look at the new time, then decide.' });
    return res.ok ? { done: decision as string } : fail(400, { message: 'That request is not yours, was already decided, or he cancelled it.' });
  },
  off: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const parsed = Decide.omit({ decision: true }).safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Bad request.' });
    const res = await callOff(me.accountId, parsed.data.id, parsed.data.startsAt || null);
    return res.ok ? { done: 'off' } : fail(409, { message: 'That session has started, has moved, or he cancelled it. Look at the list again.' });
  },
  offer: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const parsed = Offer.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Pick a time first.' });
    const [day, time, at] = parsed.data.to.split('|');
    const res = await offerTime(me.accountId, parsed.data.id, { day, time, at }, parsed.data.startsAt);
    return res.ok ? { done: 'offered' } : fail(409, { message: WHY[res.reason] ?? 'That request is not yours, was already decided, or he cancelled it.' });
  }
};
