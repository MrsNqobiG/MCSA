import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { knownRoom } from '$lib/server/posts';
import { rulesAndPins, weeklyBanner } from '$lib/server/fireside-community';
import { getPool } from '$lib/server/db';

/** L613 (MJ-04, N11): who holds the room, its rules, its pins and this week's Fireside. A sensitive room: members only. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const cfg = await knownRoom(params.id ?? '');
  if (!cfg) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  // L629: a non-open room (sensitive or any future non-open tier) is members-only. cfg.sensitive == non-open today
  // (migration 0031 CHECK), and the tier is re-read here so a future non-sensitive non-open tier stays walled too.
  const tier = (await getPool('operational').query(`SELECT tier FROM operational.rooms WHERE id = $1`, [cfg.id])).rows[0]?.tier;
  if (cfg.sensitive || tier !== 'open') {
    const m = await getPool('operational').query(`SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [cfg.id, locals.session.accountId]);
    if (!m.rowCount) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  }
  return json({ ok: true, ...(await rulesAndPins(cfg.id)), weekly: await weeklyBanner(cfg.id) }, { headers: { 'cache-control': 'no-store' } });
};
