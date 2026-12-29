import cfg from '../../../config/flexes.v0.json';
import { getPool } from './db';
import { joined } from './staff-choices';

/**
 * X-41 (F439; operator, 24 to 26 Oct) — Flexes: a team's board of care actions. OPERATIONAL store. Nothing is written: it is counted from what the
 * work itself leaves behind. One care action, done by anybody who joined, in one finished week, is one Flex for the team, however often it was done:
 * never speed, never volume, never a person. Only what was done after somebody joined counts.
 * With too few people joined the board looks exactly as it does when nothing was done, so it never tells who has not joined.
 */
export type Team = 'moderator' | 'grootman';
export interface Board { total: number; weeks: number; actions: { name: string; weeks: number }[] }

/** SQL: who did it ($1: the ids) and when. The date of a support talk is a day in South Africa. */
const DID: Record<string, string> = {
  handover: 'SELECT account_id AS who, ended_at AS at FROM operational.staff_shifts WHERE account_id = ANY($1::uuid[]) AND ended_at IS NOT NULL AND note_enc IS NOT NULL',
  appeal: 'SELECT decided_by AS who, decided_at AS at FROM operational.second_looks WHERE decided_by = ANY($1::uuid[]) AND outcome IS NOT NULL',
  support: `SELECT grootman_id AS who, (talked_on + time '23:59') AT TIME ZONE 'Africa/Johannesburg' AS at FROM operational.grootman_support WHERE grootman_id = ANY($1::uuid[]) AND talked_on IS NOT NULL`
};
/** in how many of the finished weeks each care action was done by any of these people, after each of them joined */
const count = (team: Team, who: { id: string; since: Date }[]) => Promise.all(cfg.actions[team].map(async (a) => ({ name: a.name, weeks: !who.length ? 0 : (await getPool('operational').query(
  `WITH now_week AS (SELECT date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg') AS w)
   SELECT count(DISTINCT date_trunc('week', d.at AT TIME ZONE 'Africa/Johannesburg'))::int AS n FROM (${DID[a.id]}) d
     JOIN unnest($1::uuid[], $2::timestamptz[]) j(id, since) ON j.id = d.who AND d.at >= j.since, now_week
    WHERE d.at AT TIME ZONE 'Africa/Johannesburg' < w AND d.at AT TIME ZONE 'Africa/Johannesburg' >= w - make_interval(weeks => $3)`, [who.map((w) => w.id), who.map((w) => w.since), cfg.weeks])).rows[0].n as number })));

/** null: he has not joined, so there is no board for him */
export async function boardFor(me: string, team: Team): Promise<Board | null> {
  const who = await joined(team);
  if (!who.some((w) => w.id === me)) return null;
  const actions = await count(team, who.length >= cfg.fewestJoined ? who : []);
  return { total: actions.reduce((n, a) => n + a.weeks, 0), weeks: cfg.weeks, actions };
}
/** MD-22, GM-31: his own part, on his own record page only. null: he has not joined */
export async function myPart(me: string, team: Team): Promise<Omit<Board, 'total'> | null> {
  const his = (await joined(team)).filter((w) => w.id === me);
  return his.length ? { weeks: cfg.weeks, actions: await count(team, his) } : null;
}
