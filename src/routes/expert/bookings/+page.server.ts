import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MODES, callOffBooking, decideBooking, expertCalendar, type DeskBooking, type Mode } from '$lib/server/bookings';
import { openableBookings } from '$lib/server/share-details';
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
    const row = ({ memberId: _m, createdAt: _c, startsAt, ...b }: DeskBooking) => ({ ...b, startsAt: startsAt?.toISOString() ?? null, shared: open.has(b.id) });
    return { down: false, mode, modes: MODES, requests: c.requests.map(row), upcoming: c.upcoming.map(row), past: c.past.map(row) };
  } catch { return { down: true, mode, modes: MODES, requests: [], upcoming: [], past: [] }; }
};

const Act = z.object({ id: z.uuid(), at: z.iso.datetime().or(z.literal('')), what: z.enum(['confirmed', 'declined', 'off']) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), f = await request.formData();
    const p = Act.safeParse({ id: f.get('id'), at: f.get('at'), what: f.get('what') });
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed. Try again.', ok: false });
    const { id, at, what } = p.data;
    try {
      const r = what === 'off' ? await callOffBooking(me.accountId, id, at || new Date(0).toISOString()) : await decideBooking(me.accountId, id, what, at || null);
      if (r.ok) return { ok: true, message: what === 'confirmed' ? 'Confirmed. He is told.' : 'He is told that this time can\'t happen, and that he can pick another.' };
      return fail(409, { ok: false, message: r.reason === 'moved' ? 'He changed the time since you opened this page. Look at the new time below, then decide.' : r.reason === 'started' ? 'That session has started, so it can\'t be called off here.' : 'That was already decided or cancelled. The list below is up to date.' });
    } catch { return fail(503, { ok: false, message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
