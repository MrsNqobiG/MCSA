import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { expertBookings } from '$lib/server/bookings';
import { buildCalendarIcs } from '$lib/bookings-flow.js';

/** N46 (L1141): one confirmed session as a calendar file. It names no man and no reason: a calendar is often shared. */
export const GET: RequestHandler = async ({ locals, url }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const id = z.string().uuid().safeParse(url.searchParams.get('id'));
  const b = id.success ? (await expertBookings(me.accountId)).find((x) => x.id === id.data && x.status === 'confirmed') : undefined;
  const ics = b?.startsAt ? buildCalendarIcs({ uid: b.id, start: b.startsAt.toISOString() }) : null;
  if (!ics) throw error(404, 'No confirmed session here.');
  return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="mcsa-appointment.ics"', 'cache-control': 'no-store' } });
};
