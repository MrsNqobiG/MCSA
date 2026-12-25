import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { roomFor } from '$lib/server/room-door';
import { autoRules, type AutoRules } from '$lib/server/post-holds';
import { rulesAndPins, weeklyBanner } from '$lib/server/fireside-community';

/** F196: that posts wait and for what, never which phrases (an advertiser would write around them) */
const waits = (r: AutoRules) => ({ links: r.links, words: r.words.length > 0 });
/** L613 (MJ-04, N11): who holds the room, its rules, its pins and this week's Fireside. A sensitive room: members only. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const room = await roomFor(locals.session.accountId, params.id ?? '');
  if (!room) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  return json({ ok: true, name: room.name, ...(await rulesAndPins(room.id)), waits: waits(await autoRules(room.id)), weekly: await weeklyBanner(room.id) }, { headers: { 'cache-control': 'no-store' } });
};
