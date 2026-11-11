import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { communityRooms } from '$lib/server/fireside-community';

/** L613 (N7): the open rooms opened from approved Fireside requests: names and the moderator's description only, never a
 *  member count. L624 (security review, 11 Nov): signed-in men only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, rooms: await communityRooms() });
};
