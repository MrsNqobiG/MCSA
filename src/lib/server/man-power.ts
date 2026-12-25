import cfg from '../../../config/man-power.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { log } from './log';

/**
 * F9 — Man Power (PF-03, PF-05, BM-25). OPERATIONAL store. Opt-in; four kinds, each once a day (operator, 25 Oct); its only use is his
 * share of a Fireside challenge score (29 Oct). Only he reads his total. A row says the day and the kind, never what he did.
 * Never call `earn` from a help, check-in, session or crisis path.
 */
export type Kind = 'action' | 'showed_up' | 'backed' | 'learned';
export type Earned = { points: number; did: string; dayFull: boolean };
const KINDS = new Map(cfg.kinds.map((k) => [k.id, k]));
const dayOf = (now: Date) => new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 10); // South African date

/** What he just earned, or null: Man Power is off, or that kind already counted today. Never blocks what he did. */
export async function earn(accountId: string, kind: Kind, now = new Date()): Promise<Earned | null> {
  const k = KINDS.get(kind);
  if (!k) return null;
  try {
    const op = getPool('operational');
    const got = await op.query(
      `INSERT INTO operational.man_power_earned (account_id, day, kind, points, earned_at)
       SELECT account_id, $2, $3, $4, $5 FROM operational.man_power WHERE account_id = $1 AND is_on FOR SHARE
       ON CONFLICT DO NOTHING RETURNING points`, [accountId, dayOf(now), kind, k.points, now]);
    if (!got.rowCount) return null;
    const day = (await op.query(`SELECT sum(points)::int AS n FROM operational.man_power_earned WHERE account_id = $1 AND day = $2`, [accountId, dayOf(now)])).rows[0].n;
    return { points: k.points, did: k.did, dayFull: day >= cfg.dayMax };
  } catch {
    log.error('man_power_failed', {});
    return null;
  }
}

export interface MyManPower { on: boolean; paused: boolean; total: number; todayFull: boolean; recent: { day: string; did: string; points: number }[] }
/** Off: the page shows only the switch, so no total leaves the server; `paused` says there is one waiting. */
export async function myManPower(accountId: string, now = new Date()): Promise<MyManPower> {
  const { rows } = await getPool('operational').query(
    `SELECT COALESCE((SELECT is_on FROM operational.man_power WHERE account_id = $1), false) AS "on",
            (SELECT COALESCE(sum(points), 0)::int FROM operational.man_power_earned WHERE account_id = $1) AS total,
            (SELECT COALESCE(sum(points), 0)::int FROM operational.man_power_earned WHERE account_id = $1 AND day = $2) AS today,
            (SELECT COALESCE(json_agg(json_build_object('day', x.day, 'kind', x.kind, 'points', x.points) ORDER BY x.earned_at DESC), '[]')
               FROM (SELECT day::text, kind, points, earned_at FROM operational.man_power_earned WHERE account_id = $1 ORDER BY earned_at DESC LIMIT 20) x) AS recent`, [accountId, dayOf(now)]);
  const r = rows[0];
  if (!r.on) return { on: false, paused: r.total > 0, total: 0, todayFull: false, recent: [] };
  return { on: true, paused: false, total: r.total, todayFull: r.today >= cfg.dayMax, recent: r.recent.map((x: { day: string; kind: string; points: number }) => ({ day: x.day, did: KINDS.get(x.kind)?.did ?? '', points: x.points })) };
}

/** Off asks once: keep what he has (paused) or clear it (operator, 25 Oct). */
export async function setManPower(accountId: string, to: { on: true } | { on: false; keep: boolean }): Promise<void> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO operational.man_power (account_id, is_on) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET is_on = EXCLUDED.is_on, changed_at = now()`, [accountId, to.on]);
    if (!to.on && !to.keep) await client.query(`DELETE FROM operational.man_power_earned WHERE account_id = $1`, [accountId]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(accountId, 'man_power.switched', { on: to.on });
}
