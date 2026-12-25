import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myHeld } from '$lib/server/post-holds';

/** MJ-09 (F196) — his own posts that wait for a person. Never anyone else's. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, posts: await myHeld(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
