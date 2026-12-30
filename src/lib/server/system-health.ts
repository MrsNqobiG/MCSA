import { getPool } from './db';
import { auditQueueNow, loadStatus } from './metrics';

/**
 * N67 (F225) — what the app's own checks found, for admins. It reads the monitor's store with the monitor's login, which the database holds to
 * counts and times: no name, no message, no request. It changes nothing and decides nothing about anybody.
 */
export const PROBLEM: Record<string, [string, string]> = {
  tier1_unclaimed: ['An urgent request went past its time with no professional', 'Check who is on call now, and call them.'],
  alerts_undelivered: ['An alert did not reach a phone', 'Call the professionals on call yourself, then look at Phone alerts.'],
  fallback_fired: ['A request had to go to the backups', 'Ask why the first professionals could not take it.'],
  roster_empty: ['Too few professionals are on call', 'Find somebody to go on call.'],
  audit_write_failures: ['The log of what staff do could not be written', 'Tell whoever runs the system.'],
  audit_queue_stalled: ['Lines for the log are stuck or lost', 'Tell whoever runs the system.'],
  background_failures: ['A job that runs by itself failed', 'Tell whoever runs the system.'],
  load_shedding: ['The app was busy and left out pictures or reactions', 'Watch it. If it goes on, tell whoever runs the system.'],
  app_shed: ['The app was too busy, and some pages did not open', 'Tell whoever runs the system. The help numbers still open.'],
  help_path_client_failure: ["The help card did not save or open on somebody's phone", 'Tell whoever runs the system the same day.'],
  audit_chain_broken: ['The log was changed, or a line is missing', 'Open the audit chain page, and tell the other admins.'],
  claim_latency_drift: ['Professionals take longer than usual to answer', 'Look at how many are on call.'],
  ticket_api_errors: ['Requests for help failed more often than usual', 'Tell whoever runs the system now.'],
  decrypt_volume: ['More private words were opened than usual', 'Open the decryption monitor and ask why.'],
  justification_clustering: ['Many people typed the same reason', 'Read the reasons in the log.'],
  off_hours_privileged: ['Private things were opened late at night', 'Look in the log, and ask.']
};
export interface Found { what: string; next: string; openSince: Date | null; lastSeen: Date | null; today: number }
export interface Health { found: Found[]; card: { day: string; saved: number; opened: number }[]; log: { waiting: number; lost: number }; busy: { pictures: number; reactions: number; pages: number } }

/** Everything still open, and everything seen in the last 24 hours, open ones first. */
async function found(): Promise<Found[]> {
  const { rows } = await getPool('monitor').query(
    `SELECT COALESCE(i.detector, a.detector) AS detector, i.since, a.last, COALESCE(a.n, 0) AS n
       FROM (SELECT detector, min(opened_at) AS since FROM monitor.incidents WHERE status = 'open' GROUP BY 1) i
       FULL JOIN (SELECT detector, max(at) AS last, count(*)::int AS n FROM monitor.alerts WHERE at > now() - interval '24 hours' GROUP BY 1) a USING (detector)
      ORDER BY i.since NULLS LAST, a.last DESC`);
  return rows.map((r) => { const [what, next] = PROBLEM[r.detector] ?? ['Something this page has no words for yet', 'Tell whoever runs the system.']; return { what, next, openSince: r.since, lastSeen: r.last, today: r.n }; });
}
/** The last 7 days in South Africa, with the days that had none. The phone sends only which of the two went wrong and what kind of phone it was. */
async function card(): Promise<Health['card']> {
  return (await getPool('monitor').query(
    `SELECT to_char(d, 'YYYY-MM-DD') AS day, (count(e.at) FILTER (WHERE e.event = 'sw_install_failed'))::int AS saved, (count(e.at) FILTER (WHERE e.event = 'help_fetch_failed'))::int AS opened
       FROM generate_series(((now() AT TIME ZONE 'Africa/Johannesburg')::date - 6)::timestamp, (now() AT TIME ZONE 'Africa/Johannesburg')::date::timestamp, interval '1 day') d
       LEFT JOIN analytics.events e ON e.event IN ('sw_install_failed', 'help_fetch_failed') AND e.at >= d AT TIME ZONE 'Africa/Johannesburg' AND e.at < (d + interval '1 day') AT TIME ZONE 'Africa/Johannesburg'
      GROUP BY d ORDER BY d DESC`)).rows;
}
export async function systemHealth(): Promise<Health> {
  const [f, c] = await Promise.all([found(), card()]), shed = loadStatus().shed;
  return { found: f, card: c, log: auditQueueNow(), busy: { pictures: shed.decorative, reactions: shed.feed_reactions, pages: shed.everything_else } };
}
