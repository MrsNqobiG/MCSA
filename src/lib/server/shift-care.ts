import cfg from '../../../config/shift-care.v0.json';
import { getPool } from './db';
import { decryptField, encryptField } from './crypto';
import { ON } from './shifts';

/**
 * N58 (L974) — looking after a moderator on shift. How much he read is counted from his own lines in the AUDIT store when he opens the page.
 * A break is an offer and his to end; it never closes the review queue to him while nobody else is on (review-gate.ts). How he is: OPERATIONAL
 * store, on his own shift, scrambled, read by him alone. Neither a break nor an answer is written in the log, and no page shows them to anybody else.
 */
const op = () => getPool('operational');
/** ⟦CLINICIAN-UNSIGNED⟧ a stand-in */
export const OFFER_AFTER = cfg.offerAfter as number | null;
export const HOW = ['fine', 'heavy', 'rather_not'] as const;
export type How = (typeof HOW)[number];
/** the shift he can still say something about: on now, or over for less than a day */
const RECENT = `SELECT id FROM operational.staff_shifts WHERE account_id = $1 AND started_at > now() - interval '24 hours' ORDER BY started_at DESC LIMIT 1`;

export interface Care { on: boolean; read: number; offered: boolean; limitSet: boolean; restUntil: string | null; recent: boolean; answers: { at: string; how: string }[]; support: boolean }
export async function care(me: string, offerAfter: number | null = OFFER_AFTER): Promise<Care> {
  const [shift, said, changed] = await Promise.all([
    op().query(`SELECT s.started_at, s.rest_until, ${ON} AS on, s.rest_until > now() AS resting FROM operational.staff_shifts s WHERE s.id = (${RECENT})`, [me]),
    op().query('SELECT started_at, after_enc FROM operational.staff_shifts WHERE account_id = $1 AND after_enc IS NOT NULL ORDER BY started_at DESC LIMIT 20', [me]),
    op().query(`SELECT 1 FROM operational.staff_notices n JOIN operational.second_looks l ON l.notice_id = n.id WHERE n.decided_by = $1 AND l.outcome = 'changed' AND l.decided_at > now() - interval '7 days' LIMIT 1`, [me])
  ]);
  const s = shift.rows[0], answers = said.rows.map((r) => ({ at: r.started_at.toISOString(), how: decryptField(r.after_enc) }));
  const n = s ? (await getPool('audit').query(
    `SELECT count(*)::int AS read, count(*) FILTER (WHERE at > COALESCE($3::timestamptz, $2::timestamptz))::int AS since FROM audit.log WHERE actor = $1 AND event_type = 'review.marked_reviewed' AND at >= $2::timestamptz`, [me, s.started_at, s.rest_until])).rows[0] : { read: 0, since: 0 };
  return { on: !!s?.on, read: n.read, offered: !!s?.on && !s.resting && offerAfter !== null && n.since >= offerAfter, limitSet: offerAfter !== null, restUntil: s?.on && s.resting ? s.rest_until.toISOString() : null,
    recent: !!s, answers, support: n.read > 0 || !!changed.rowCount || (answers[0]?.how === 'heavy' && !!s && answers[0].at === s.started_at.toISOString()) };
}
/** false: he is not on shift, so there is nothing to rest from */
export const rest = async (me: string): Promise<boolean> => !!(await op().query(`UPDATE operational.staff_shifts s SET rest_until = now() + make_interval(mins => $2) WHERE s.account_id = $1 AND ${ON}`, [me, cfg.restMinutes])).rowCount;
export const back = async (me: string): Promise<void> => { await op().query('UPDATE operational.staff_shifts SET rest_until = now() WHERE account_id = $1 AND rest_until > now()', [me]); };
/** "rather not" keeps nothing, and takes out what he said before about this shift. false: no shift in the last day */
export const say = async (me: string, how: How): Promise<boolean> => !!(await op().query(`UPDATE operational.staff_shifts SET after_enc = $2 WHERE id = (${RECENT})`, [me, how === 'rather_not' ? null : encryptField(how)])).rowCount;
export const clearAnswers = async (me: string): Promise<void> => { await op().query('UPDATE operational.staff_shifts SET after_enc = NULL WHERE account_id = $1', [me]); };

const MONDAY = `date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg'`;
/** MD-03: how many shifts he worked last week, Monday to Sunday. For a thank-you to him, never for a list. */
export const lastWeek = async (me: string): Promise<number> => (await op().query(
  `SELECT count(*)::int AS n FROM operational.staff_shifts WHERE account_id = $1 AND started_at < ${MONDAY} AND started_at >= ${MONDAY} - interval '7 days'`, [me])).rows[0].n;
