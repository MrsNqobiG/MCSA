import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { getPrefs, myRoomSwitches, setPref } from '$lib/server/room-prefs';
import { knownRoom } from '$lib/server/posts';

/** L607 (W6, A18): his switches for one room — read, and one switch at a time saved. No roomId: all his rooms (N32, N14). */
const RoomId = z.string().min(1).max(32);
const Body = z.object({ roomId: RoomId, key: z.enum(['notify', 'moodRing', 'showOnProfile']), on: z.boolean() });

export const GET: RequestHandler = async ({ url, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!url.searchParams.has('roomId')) return json({ ok: true, rooms: await myRoomSwitches(locals.session.accountId) });
  const roomId = RoomId.safeParse(url.searchParams.get('roomId'));
  const room = roomId.success ? await knownRoom(roomId.data) : null;
  if (!roomId.success || !room || room.wall) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  return json({ ok: true, prefs: await getPrefs(locals.session.accountId, roomId.data) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  // L624 (security review, 11 Nov; CLAUDE.md §4): every write route is rate-limited
  if (await limited(`room-prefs:${locals.session.accountId}`, 120, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  const r = await setPref(locals.session.accountId, parsed.data.roomId, parsed.data.key, parsed.data.on);
  return r.ok ? json(r) : json(r, { status: 404 });
};
