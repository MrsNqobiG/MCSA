import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { calendarFile, oneEvent } from '$lib/server/events';

/** N12 (F173): the event as a calendar file. The same file for everyone; nothing about him is in it. */
export const GET: RequestHandler = async ({ params }) => {
  const e = z.uuid().safeParse(params.id).success ? await oneEvent(null, params.id).catch(() => { throw error(503, 'The calendar file could not be made. Try again in a moment.'); }) : null;
  if (!e) throw error(404, 'That event is not here.');
  return new Response(calendarFile(e), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="event.ics"', 'cache-control': 'no-store' } });
};
