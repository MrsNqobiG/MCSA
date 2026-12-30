import { getPool } from './db';

/** F40 (MJ-02). CLINICAL store, times only: the sealed value is never read here. "Today" is the South African day. */
const MIDNIGHT = `date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg'`;
/** one that waited on his phone (checkin.ts writes how long) belongs to the day he tapped it, not the day it arrived */
const WAITED = `make_interval(secs => coalesce(substring(derived_from from '^queued on device ([0-9]{1,9})s$')::int, 0))`;
/** one whose age nobody knows is not counted as today's: he can check in again, and no number says more than we know */
const TODAY = `at >= ${MIDNIGHT} AND at - ${WAITED} >= ${MIDNIGHT} AND derived_from IS DISTINCT FROM 'queued on device, wait not known'`;

export const checkedInToday = async (accountId: string): Promise<boolean> =>
  ((await getPool('clinical').query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1 AND ${TODAY} LIMIT 1`, [accountId])).rowCount ?? 0) > 0;

const FEWEST = 10, STEP = 5;
/** What a man may be told: down to the nearest 5, and nothing at all under 10. */
export const roundedMen = (n: number): number | null => (n < FEWEST ? null : n - (n % STEP));
const SLOT_S = 15 * 60;
/** Counted up to the last quarter-hour on the clock, the same for everybody and on every server: asking again and again must not
 *  show the moment one more man checked in. His own may be counted a little later. */
export async function menToday(now = Date.now()): Promise<number | null> {
  const slot = Math.floor(now / 1000 / SLOT_S) * SLOT_S;
  return roundedMen((await getPool('clinical').query(`SELECT count(DISTINCT account_ref)::int AS n FROM clinical.checkins WHERE ${TODAY} AND at <= to_timestamp($1)`, [slot])).rows[0].n);
}
