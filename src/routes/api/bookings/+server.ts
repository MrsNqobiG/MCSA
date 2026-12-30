import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestBooking, myBookings, acceptOffer, cancelBooking, moveBooking, MODES } from '$lib/server/bookings';
import { bookedPros, CHIPS, firstQuestions, rate, RATINGS, setReminders, STOPPED } from '$lib/server/booking-followups';
import { limited } from '$lib/server/ratelimit';

/** A24 — a member asks a verified expert for a session (POST), sees his own requests (GET), cancels one (POST with cancel). */
const Body = z.union([
  z.object({ expertHandle: z.string().min(3).max(24), mode: z.enum(MODES), day: z.string().min(1).max(12), time: z.string().min(1).max(8) }),
  z.object({ cancel: z.string().uuid() }),
  z.object({ move: z.string().uuid(), day: z.string().min(1).max(12), time: z.string().min(1).max(8), at: z.iso.datetime() }), // F21 · HP-28
  z.object({ accept: z.string().uuid(), at: z.iso.datetime() }), // L841 · PR-22: yes to the time the professional put forward
  z.object({ remind: z.string().uuid(), day: z.boolean(), hour: z.boolean() }), // HP-27
  z.object({ rate: z.string().uuid(), rating: z.enum(RATINGS).nullable(), chips: z.array(z.string().refine((c) => CHIPS.includes(c))).max(CHIPS.length) }), // HP-29
  z.object({ first: z.boolean().nullable(), stopped: z.string().refine((s) => STOPPED.includes(s)).nullable(), skip: z.boolean() }) // HP-31
]);

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (url.searchParams.has('pros')) return json({ ok: true, pros: await bookedPros(locals.session.accountId) }); // HP-30
  return json({ ok: true, bookings: await myBookings(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  // F21: cancelling has its own allowance, and so have the small taps, so neither can use up the other
  const kind = !parsed.success || 'expertHandle' in parsed.data || 'move' in parsed.data ? '' : 'cancel' in parsed.data ? ':cancel' : ':small';
  if (await limited(`booking${kind}:${locals.session.accountId}`, kind === ':small' ? 60 : 10, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if ('cancel' in parsed.data) {
    const res = await cancelBooking(locals.session.accountId, parsed.data.cancel);
    return json(res, { status: res.ok ? 200 : 400 });
  }
  const me = locals.session.accountId, d = parsed.data;
  if ('move' in d) { const r = await moveBooking(me, d.move, d); return json(r, { status: r.ok ? 200 : 409 }); }
  if ('accept' in d) { const r = await acceptOffer(me, d.accept, d.at); return json(r, { status: r.ok ? 200 : 409 }); }
  if ('remind' in d) { const r = await setReminders(me, d.remind, d.day, d.hour); return json(r, { status: r.ok ? 200 : 409 }); }
  if ('rate' in d) { const r = await rate(me, d.rate, d.rating, d.chips); return json(r, { status: r.ok ? 200 : 409 }); }
  if ('skip' in d) { const r = await firstQuestions(me, d.skip ? null : d); return json(r, { status: r.ok ? 200 : 409 }); }
  const { expertHandle, ...slot } = d;
  const res = await requestBooking(locals.session.accountId, expertHandle, slot);
  return json(res, { status: res.ok ? 200 : 400 });
};
