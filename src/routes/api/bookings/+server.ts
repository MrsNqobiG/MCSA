import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestBooking, myBookings, cancelBooking, MODES } from '$lib/server/bookings';
import { limited } from '$lib/server/ratelimit';

/** A24 — a member asks a verified expert for a session (POST), sees his own requests (GET), cancels one (POST with cancel). */
const Body = z.union([
  z.object({ expertHandle: z.string().min(3).max(24), mode: z.enum(MODES), day: z.string().min(1).max(12), time: z.string().min(1).max(8) }),
  z.object({ cancel: z.string().uuid() })
]);

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, bookings: await myBookings(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`booking:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if ('cancel' in parsed.data) {
    const res = await cancelBooking(locals.session.accountId, parsed.data.cancel);
    return json(res, { status: res.ok ? 200 : 400 });
  }
  const { expertHandle, ...slot } = parsed.data;
  const res = await requestBooking(locals.session.accountId, expertHandle, slot);
  return json(res, { status: res.ok ? 200 : 400 });
};
