import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { roomFor } from '$lib/server/room-door';
import { weeklyBanner } from '$lib/server/fireside-community';
import { roomPosts } from '$lib/server/feed';

/** N11 — this week's Fireside for a room, and what was said since its moderator opened it. The answers are ordinary posts of the room. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId, room = await roomFor(me, params.id ?? '');
  if (!room) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  const weekly = await weeklyBanner(room.id);
  const words = weekly?.openedAt ? (await roomPosts(me, room.id, 200, { from: weekly.openedAt, to: weekly.endsAt! })).map((p) => ({ id: p.id, handle: p.handle, mine: p.mine, body: p.body, createdAt: p.createdAt })) : [];
  return json({ ok: true, room, weekly, words }, { headers: { 'cache-control': 'no-store' } });
};
