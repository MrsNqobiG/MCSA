import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { notifyByRoom } from '$lib/server/room-prefs';

/** N32 — his rooms and whether each may notify him. A switch is saved through POST /api/rooms/prefs (key: notify). */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, rooms: await notifyByRoom(locals.session.accountId) });
};
