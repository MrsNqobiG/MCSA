import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { roomPosts } from '$lib/server/feed';
import { knownRoom } from '$lib/server/posts';

export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const room = await knownRoom(params.id);
  if (!room || room.wall) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  return json({ ok: true, posts: await roomPosts(locals.session.accountId, params.id) }, { headers: { 'cache-control': 'no-store' } });
};
