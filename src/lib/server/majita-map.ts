import type pg from 'pg';
import { getPool } from './db';
import { log } from './log';
import { hasConsent, recordConsent } from './identity';
import { aggregateBrotherhoodMap, SA_PROVINCES } from '../brotherhood-map.js';

/**
 * The Majita map's real count (A13; operator, 19 Oct; "a man is counted only if he opts in", 23 Dec).
 * Three stores, one login each, and no way back from the number to the man:
 *  - operational: his yes ('majita_map') and the province he chooses to give;
 *  - clinical: whether today's check-in was the one counted, so he is counted once a day;
 *  - analytics: one number per province for today. No man, mood, time or earlier day (migration 0055).
 */
const DAY = `'Africa/Johannesburg'`; // a day is a South African day
export interface MapSetting { on: boolean; province: string | null }

export async function mapSetting(accountId: string): Promise<MapSetting> {
  const { rows } = await getPool('operational').query<{ on: boolean | null; province: string | null }>(
    `SELECT p.province, (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = p.account_id AND c.purpose = 'majita_map' ORDER BY c.id DESC LIMIT 1) AS "on"
       FROM operational.profiles p WHERE p.account_id = $1`, [accountId]);
  const on = rows[0]?.on === true;
  return { on, province: on ? rows[0].province : null };
}

/**
 * F70: a yes and its province are saved together, so he is never counted under "no province" in between. A no is recorded
 * first and on its own, so a failure after it can only leave him uncounted.
 */
export async function setMap(accountId: string, want: { on: boolean; province?: string | null }): Promise<MapSetting> {
  const province = want.on ? want.province ?? null : null;
  if (province !== null && !SA_PROVINCES.includes(province)) throw new Error('unknown province');
  const save = (db: pg.Pool | pg.PoolClient) => db.query(`UPDATE operational.profiles SET province = $2, updated_at = now() WHERE account_id = $1`, [accountId, province]);
  if (want.on) {
    if (!(await moveProvince(accountId, province))) await recordConsent(accountId, 'majita_map', true, {}, save);
  } else {
    if (await hasConsent(accountId, 'majita_map')) await recordConsent(accountId, 'majita_map', false);
    await save(getPool('operational'));
  }
  return { on: want.on, province };
}

/**
 * F154: a new province while his yes stands. False when it does not: then nothing is kept, and it is never read as a new yes
 * (he may have stopped it on another page). The same lock as recordConsent, so his no and this are decided in order.
 */
export async function moveProvince(accountId: string, province: string | null): Promise<boolean> {
  if (province !== null && !SA_PROVINCES.includes(province)) throw new Error('unknown province');
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT 1 FROM operational.accounts WHERE id = $1 FOR NO KEY UPDATE`, [accountId]);
    const on = (await client.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'majita_map' ORDER BY id DESC LIMIT 1`, [accountId])).rows[0]?.granted === true;
    if (on) await client.query(`UPDATE operational.profiles SET province = $2, updated_at = now() WHERE account_id = $1`, [accountId, province]);
    await client.query('COMMIT');
    return on;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** The first check-in made today by a man who opted in: the one that is counted. Two at once wait for each other here. */
async function markCounted(accountId: string, checkinId: string): Promise<string | null> {
  const client = await getPool('clinical').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended('majita_map:' || $1, 0))`, [accountId]);
    const { rows } = await client.query<{ day: string }>(
      `UPDATE clinical.checkins c SET on_map = true WHERE c.id = $1 AND c.account_ref = $2 AND (c.captured_at AT TIME ZONE ${DAY})::date = (now() AT TIME ZONE ${DAY})::date
          AND NOT EXISTS (SELECT 1 FROM clinical.checkins o WHERE o.account_ref = $2 AND o.on_map AND (o.captured_at AT TIME ZONE ${DAY})::date = (now() AT TIME ZONE ${DAY})::date)
        RETURNING to_char(c.captured_at AT TIME ZONE ${DAY}, 'YYYY-MM-DD') AS day`, [checkinId, accountId]);
    await client.query('COMMIT');
    return rows[0]?.day ?? null;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Count a check-in that is already saved. The caller never waits for this and it never throws: when any part fails, the
 * number is only smaller. Nothing here says who, when or how he felt.
 */
export async function countOnMap(accountId: string, checkinId: string): Promise<void> {
  try {
    const mine = await mapSetting(accountId); // asked live, as every consent is
    if (!mine.on) return;
    const day = await markCounted(accountId, checkinId);
    if (!day) return;
    await getPool('analytics').query(
      `INSERT INTO analytics.map_today AS m (province, day, n) VALUES ($1, $2, 1)
       ON CONFLICT (province) DO UPDATE SET n = CASE WHEN m.day = EXCLUDED.day THEN m.n + 1 ELSE 1 END, day = EXCLUDED.day WHERE m.day <= EXCLUDED.day`, [mine.province ?? 'none', day]);
  } catch {
    log.warn('map_count_failed', {});
  }
}

/** Today's map with the hiding rule applied. The true numbers never leave this function. */
export async function mapToday() {
  const { rows } = await getPool('analytics').query<{ province: string; n: number }>(
    `SELECT province, n FROM analytics.map_today WHERE day = (now() AT TIME ZONE ${DAY})::date`);
  return aggregateBrotherhoodMap(rows.flatMap((r) => Array.from({ length: r.n }, () => ({ province: r.province, optedIn: true }))));
}

/** Did he check in today, and was he counted? Yes or no only. */
export async function myDay(accountId: string): Promise<{ checkedInToday: boolean; counted: boolean }> {
  const { rows } = await getPool('clinical').query<{ any: boolean; counted: boolean }>(
    `SELECT count(*) > 0 AS any, coalesce(bool_or(on_map), false) AS counted FROM clinical.checkins
      WHERE account_ref = $1 AND captured_at >= date_trunc('day', now() AT TIME ZONE ${DAY}) AT TIME ZONE ${DAY}`, [accountId]);
  return { checkedInToday: rows[0].any, counted: rows[0].counted };
}
