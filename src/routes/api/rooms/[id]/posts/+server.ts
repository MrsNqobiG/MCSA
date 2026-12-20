import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { roomPostsPage } from '$lib/server/feed';
import { knownRoom } from '$lib/server/posts';
import { looksLikeCursor } from '$lib/server/page-cursor';

/** F-08: one page of the room's newest posts, newest first; `next` is the cursor for `?before=` (older), null on the last. */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!await knownRoom(params.id)) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  const before = url.searchParams.get('before') || null;
  if (before !== null && !looksLikeCursor(before)) return json({ ok: false, reason: 'bad_cursor' }, { status: 400 });
  const page = await roomPostsPage(locals.session.accountId, params.id, { before }).catch(() => null);
  if (!page) return json({ ok: false, reason: 'bad_cursor' }, { status: 400 });
  return json({ ok: true, posts: page.posts, next: page.next }, { headers: { 'cache-control': 'no-store' } });
};
