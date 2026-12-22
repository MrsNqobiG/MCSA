import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { knownRoom } from '$lib/server/posts';
import { rulesAndPins, weeklyBanner } from '$lib/server/fireside-community';
import { getPool } from '$lib/server/db';
import { membersOnly } from '$lib/server/room-access';

/** L613 (MJ-04, N11): who holds the room, its rules, its pins and this week's Fireside. A sensitive room: members only. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const cfg = await knownRoom(params.id ?? '');
  if (!cfg || cfg.wall) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  // L629/L631: members only when sensitive, or when the tier is KNOWN and not open (room-access.ts). A design room with no
  // row yet (rows are written lazily) is open, never walled.
  const tier = (await getPool('operational').query(`SELECT tier FROM operational.rooms WHERE id = $1`, [cfg.id])).rows[0]?.tier as string | undefined;
  if (membersOnly(cfg, tier)) {
    const m = await getPool('operational').query(`SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [cfg.id, locals.session.accountId]);
    if (!m.rowCount) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  }
  return json({ ok: true, ...(await rulesAndPins(cfg.id)), weekly: await weeklyBanner(cfg.id) }, { headers: { 'cache-control': 'no-store' } });
};
