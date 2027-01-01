import { getPool } from './db';
import cfg from '../../../config/room-health.v0.json';

/**
 * U10 — D1 Room health: "Signals about the room, never about one man." (the mock-up's own D1 line). For moderators and
 * admins only (served inside the staff summary, which checks the role and the second factor). COUNTS ONLY: never a
 * handle, a post's words or an account id. Abuse reports only (operational.reports); the distress queue is never read
 * here (the two-queue rule). Private Firesides are left out (their name and pace would point at a few men).
 * The state word follows config/room-health.v0.json (OPS-UNSIGNED). Days are South African days.
 */
export type RoomState = 'Needs a visit' | 'Busy' | 'Quiet' | 'Steady';
/** a support room's small numbers are withheld (suppressed: true): days empty, the counts null, the state from the full counts */
export interface RoomHealth { id: string; name: string; days: number[]; thisWeek: number | null; lastWeek: number | null; changePct: number | null; openReports: number | null; lastDecisionDays: number | null; state: RoomState; suppressed: boolean }

export function stateFor(thisWeek: number, lastWeek: number): { changePct: number | null; state: RoomState } {
  const changePct = lastWeek >= cfg.minPriorWeekPostsToCompare ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
  if (changePct !== null && changePct <= -cfg.needsVisitDropPct) return { changePct, state: 'Needs a visit' };
  if (changePct !== null && changePct >= cfg.busyRisePct) return { changePct, state: 'Busy' };
  if (thisWeek < cfg.quietBelowPostsPerWeek) return { changePct, state: 'Quiet' };
  return { changePct, state: 'Steady' };
}

export async function roomHealth(): Promise<RoomHealth[]> {
  const days = cfg.windowDays;
  const { rows } = await getPool('operational').query(
    `WITH d AS (SELECT generate_series(0, $1 - 1) AS ago),
          today AS (SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date AS t)
     SELECT r.id, r.name, r.sensitive,
            ARRAY(SELECT count(p.id)::int FROM d LEFT JOIN operational.posts p
                     ON p.room_id = r.id AND p.parent_id IS NULL AND NOT p.is_demo AND p.derived_from IS DISTINCT FROM 'held_unpublished' -- L831: never published
                    AND p.created_at >= now() - make_interval(days => $1 + 1) -- review U10: lets the room index cut the scan
                    AND (p.created_at AT TIME ZONE 'Africa/Johannesburg')::date = (SELECT t FROM today) - d.ago
                   GROUP BY d.ago ORDER BY d.ago DESC) AS days,
            (SELECT count(*)::int FROM operational.reports x WHERE x.room_id = r.id AND x.status = 'open' AND NOT x.is_demo_target) AS open_reports,
            (SELECT (SELECT t FROM today) - (max(x.decided_at) AT TIME ZONE 'Africa/Johannesburg')::date
               FROM operational.reports x WHERE x.room_id = r.id AND x.decided_at IS NOT NULL AND NOT x.is_demo_target) AS last_decision_days
       FROM operational.rooms r
      WHERE r.tier NOT IN ('private', 'crew') AND NOT r.wall
      ORDER BY r.name`,
    [days]
  );
  return rows.map((r) => {
    const d = (r.days as number[]).map(Number);
    const thisWeek = d.slice(-7).reduce((a, b) => a + b, 0);
    const lastWeek = d.slice(-14, -7).reduce((a, b) => a + b, 0);
    const { changePct, state } = stateFor(thisWeek, lastWeek);
    const openReports = Number(r.open_reports);
    const lastDecisionDays = r.last_decision_days === null ? null : Number(r.last_decision_days);
    // review U10: in a support room a small number could point at one man, so it is withheld (the state word stays)
    const small = r.sensitive && (thisWeek < cfg.sensitiveMinCount || lastWeek < cfg.sensitiveMinCount);
    return {
      id: r.id, name: r.name, days: small ? [] : d, thisWeek: small ? null : thisWeek, lastWeek: small ? null : lastWeek, changePct: small ? null : changePct,
      openReports: r.sensitive && openReports > 0 && openReports < cfg.sensitiveMinCount ? null : openReports, lastDecisionDays, state, suppressed: small
    };
  });
}
