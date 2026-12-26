import type { Pool, PoolClient } from 'pg';
import cfg from '../../../config/moderation.v0.json';
import { getPool } from './db';

/**
 * L839 (MD-07, MD-08, MD-18): one moderator has a report, or a post that waits, while he reads it. Enforcement only: a man who presses for help
 * is in another queue that this file cannot name. How long is a stand-in for the moderation lead (config/moderation.v0.json, holdMinutes).
 */
export type Thing = 'report' | 'post';
type Staff = { accountId: string; role: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COL = { report: 'report_id', post: 'hold_id' } as const, FROM = { report: `operational.reports WHERE status = 'open'`, post: `operational.post_holds WHERE state = 'waiting'` } as const;
const op = () => getPool('operational');

/** He opens it: his until then, and longer each time he opens it. `mine: false`: somebody else has it. null: it can't be taken. */
export async function take(me: Staff, thing: Thing, id: string): Promise<{ mine: boolean; until: string } | null> {
  if (!['moderator', 'admin'].includes(me.role) || !UUID.test(id)) return null;
  const c = COL[thing];
  for (let i = 0; i < 2; i++) { // twice: the other one's hold can end between the two questions
    const got = (await op().query(
      `INSERT INTO operational.moderation_holds AS k (${c}, account_id, until_at) SELECT id, $2, now() + make_interval(mins => $3) FROM ${FROM[thing]} AND id = $1
       ON CONFLICT (${c}) DO UPDATE SET account_id = EXCLUDED.account_id, until_at = EXCLUDED.until_at, captured_at = now() WHERE k.account_id = EXCLUDED.account_id OR k.until_at <= now() RETURNING until_at`, [id, me.accountId, cfg.holdMinutes])).rows[0];
    if (got) return { mine: true, until: got.until_at.toISOString() };
    const until = await takenByOther(me.accountId, thing, id); if (until) return { mine: false, until };
  }
  return null;
}
/** until when somebody else has it, or null. `on`: inside a decision's own transaction */
export async function takenByOther(me: string, thing: Thing, id: string, on: Pool | PoolClient = op()): Promise<string | null> {
  return UUID.test(id) ? (await on.query(`SELECT until_at FROM operational.moderation_holds WHERE ${COL[thing]} = $1 AND account_id <> $2 AND until_at > now()`, [id, me])).rows[0]?.until_at.toISOString() ?? null : null;
}
/** decided: nobody has it any more */
export const drop = async (thing: Thing, id: string, on: PoolClient): Promise<void> => { await on.query(`DELETE FROM operational.moderation_holds WHERE ${COL[thing]} = $1`, [id]); };
export async function giveBack(me: string, thing: Thing, id: string): Promise<void> {
  if (UUID.test(id)) await op().query(`DELETE FROM operational.moderation_holds WHERE ${COL[thing]} = $1 AND account_id = $2`, [id, me]);
}
export const giveAllBack = async (me: string): Promise<void> => { await op().query('DELETE FROM operational.moderation_holds WHERE account_id = $1', [me]); };
export const holding = async (me: string): Promise<number> => (await op().query('SELECT count(*)::int AS n FROM operational.moderation_holds WHERE account_id = $1 AND until_at > now()', [me])).rows[0].n;
export interface Taken { id: string; kind: string; until: string }
/** what others have now: that it is taken and until when. Never by whom. */
export async function takenReports(me: string): Promise<Taken[]> {
  return (await op().query(`SELECT r.id, r.target_kind, k.until_at FROM operational.moderation_holds k JOIN operational.reports r ON r.id = k.report_id WHERE r.status = 'open' AND k.account_id <> $1 AND k.until_at > now() ORDER BY r.created_at LIMIT 50`, [me])).rows.map((r) => ({ id: r.id, kind: r.target_kind, until: r.until_at.toISOString() }));
}
