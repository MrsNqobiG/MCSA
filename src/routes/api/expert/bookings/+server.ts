import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { expertBookings, decideBooking } from '$lib/server/bookings';

/** E4 — the expert's own requests (GET) and a confirm/decline (POST). Verified experts only; only their own bookings. */
const Body = z.object({ id: z.string().uuid(), decision: z.enum(['confirmed', 'declined']), startsAt: z.iso.datetime().nullable() });

export const GET: RequestHandler = async ({ locals }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  return json({ ok: true, bookings: await expertBookings(me.accountId) });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await decideBooking(me.accountId, parsed.data.id, parsed.data.decision, parsed.data.startsAt);
  return json(res, { status: res.ok ? 200 : 400 });
};
