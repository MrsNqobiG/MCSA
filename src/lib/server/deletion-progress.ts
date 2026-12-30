import retention from '../../../config/retention.v0.json';
import { getPool } from './db';

/**
 * N65 (F381) — how far the deletions men asked for in the app are. Admins only: numbers and one date, never who. It changes nothing.
 * LATE is a stand-in: the job runs every hour, so three hours after the day came is two runs that did not do it.
 */
export const GONE_DAYS = 30, LATE_HOURS = 3;
/** Every place in the health store where the job takes a man out itself (there is no link to his account there). Held to the list in tests/tier1/deletion-covers.test.ts. */
export const HIS: readonly (readonly [table: string, id: string])[] = [
  ['checkins', 'account_ref'], ['crisis_tickets', 'raised_by'], ['expert_questions', 'asked_by'], ['review_items', 'account_ref'], ['session_starts', 'man_ref'], ['session_starts', 'pro_ref'], ['handover_notes', 'man_ref'], ['journal_asks', 'man_ref'], ['journal_asks', 'pro_ref'],
  ['pro_tasks', 'man_ref'], ['pro_tasks', 'pro_ref'], ['note_asks', 'man_ref'], ['session_notes', 'man_ref'], ['supervision_flags', 'flagged_by'], ['tool_shares', 'man_ref'], ['tool_shares', 'pro_ref']
];
export interface Progress { waiting: number; held: number; soon: number; late: number; lateSince: string | null; gone: number; left: number }

export async function deletionProgress(me: { accountId: string; role: string }): Promise<Progress> {
  if (me.role !== 'admin') throw new Error('forbidden');
  const asked = (await getPool('operational').query(`SELECT id, deletion_requested_at + make_interval(days => $1) AS due, now() AS now FROM operational.accounts WHERE deletion_requested_at IS NOT NULL ORDER BY deletion_requested_at`, [retention.deletionGraceDays])).rows as { id: string; due: Date; now: Date }[];
  const due = asked.filter((r) => r.due <= r.now), cl = getPool('clinical');
  const open = new Set(retention.holds.openCrisisTicket && due.length ? (await cl.query(`SELECT DISTINCT raised_by AS id FROM clinical.crisis_tickets WHERE raised_by = ANY($1) AND status <> 'closed'`, [due.map((r) => r.id)])).rows.map((r) => r.id as string) : []);
  const ready = due.filter((r) => !open.has(r.id)), late = ready.filter((r) => +r.now - +r.due > LATE_HOURS * 3_600_000);
  const gone = (await getPool('audit').query(`SELECT DISTINCT meta->>'accountRef' AS id FROM audit.log WHERE event_type = 'subject.deleted' AND at > now() - make_interval(days => $1)`, [GONE_DAYS])).rows.map((r) => r.id as string);
  const left = gone.length ? (await cl.query(`SELECT count(DISTINCT x.id)::int AS n FROM (${HIS.map(([t, c]) => `SELECT ${c} AS id FROM clinical.${t} WHERE ${c} = ANY($1::uuid[])`).join(' UNION ALL ')}) x`, [gone])).rows[0].n as number : 0;
  return { waiting: asked.length - due.length, held: open.size, soon: ready.length - late.length, late: late.length, lateSince: late[0]?.due.toISOString() ?? null, gone: gone.length, left };
}
/** the ones that should have happened, for the admin page */
export const deletionsLate = async (): Promise<number> => (await deletionProgress({ accountId: '', role: 'admin' })).late;
