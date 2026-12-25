import { getPool } from './db';
import { knownRoom } from './posts';
import { membersOnly } from './room-access';

/** L629/L631, shared since F10: the room, if this man may read about it. A sensitive or private room, or a crew: its members only. A wall
 *  is not a room to visit. null looks the same for "not there" and "not for you". */
export async function roomFor(accountId: string, roomId: string): Promise<{ id: string; name: string } | null> {
  const cfg = await knownRoom(roomId);
  if (!cfg || cfg.wall) return null;
  const op = getPool('operational');
  // a design room with no row yet (rows are written lazily) is open, never walled
  const tier = (await op.query(`SELECT tier FROM operational.rooms WHERE id = $1`, [cfg.id])).rows[0]?.tier as string | undefined;
  if (membersOnly(cfg, tier) && !(await op.query(`SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [cfg.id, accountId])).rowCount) return null;
  return { id: cfg.id, name: cfg.name };
}
