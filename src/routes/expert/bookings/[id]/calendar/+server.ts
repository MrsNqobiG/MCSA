import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { confirmedStart } from '$lib/server/bookings';
import { buildCalendarIcs } from '$lib/bookings-flow.js';

/** N46 "Add to my calendar" (F163): one confirmed session of his. The file says "MCSA appointment" and the start; never the man's name. */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const start = /^[0-9a-f-]{36}$/i.test(params.id) ? await confirmedStart(me.accountId, params.id) : null;
  const ics = start && buildCalendarIcs({ uid: params.id, start: start.toISOString() });
  if (!ics) throw error(404, 'That session is not confirmed, or it is not yours.');
  return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="appointment.ics"', 'cache-control': 'no-store' } });
};
