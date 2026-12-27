import cfg from '../../../config/case-cap.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { log } from './log';
import { supervises } from './supervision';

/**
 * N45 (F343) ⟦CLINICIAN-UNSIGNED⟧ — how many men one professional has in hand at most. The clinical lead sets it. At the cap a NEW man is
 * offered no time with him; a man he already sees is never turned away. It never stands between a man and help: a help request
 * goes out as before (triage.ts asks nothing here), and when the requests he holds can't be counted, only his sessions count.
 */
type Me = { accountId: string; role: string };
const op = () => getPool('operational');
export const LEAST = 1, MOST = 40, KEPT_DAYS = cfg.countsForDays, RECOMMENDED = cfg.most;
/** SQL over `b`: this man is in his hands: he waits for an answer, has a session ahead, or had one in the last while */
const HIS = `((b.status IN ('requested', 'confirmed') AND (b.starts_at IS NULL OR b.starts_at > now())) OR (b.status = 'confirmed' AND b.starts_at > now() - make_interval(days => ${KEPT_DAYS})))`;

export async function cap(): Promise<{ most: number; set: string | null }> {
  const r = (await op().query('SELECT most, captured_at FROM operational.case_caps ORDER BY id DESC LIMIT 1')).rows[0];
  return r ? { most: r.most, set: r.captured_at.toISOString() } : { most: RECOMMENDED, set: null };
}
/** Only the one who supervises the professionals. */
export async function setCap(me: Me, most: number): Promise<'ok' | 'forbidden' | 'bad_number'> {
  if (!(await supervises(me.accountId))) return 'forbidden';
  if (!Number.isInteger(most) || most < LEAST || most > MOST) return 'bad_number';
  await op().query('INSERT INTO operational.case_caps (most, set_by) VALUES ($1, $2)', [most, me.accountId]);
  await auditEvent(me.accountId, 'case_cap.set', { most }); return 'ok';
}
/** Help requests he holds now. A count: which man it is stays in the clinical store, so a man with both counts twice. null: we could not tell. */
async function holding(expertId: string): Promise<number | null> {
  try { return (await getPool('clinical').query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE claimed_by = $1 AND status = 'claimed' AND (lease_until IS NULL OR lease_until > now())`, [expertId])).rows[0].n; }
  catch { log.error('case_cap_count_failed', {}); return null; }
}
const seeing = async (expertId: string): Promise<number> => (await op().query(`SELECT count(DISTINCT b.member_account_id)::int AS n FROM operational.bookings b WHERE b.expert_account_id = $1 AND ${HIS}`, [expertId])).rows[0].n;
export interface InHand { men: number; requests: number | null; most: number; full: boolean }
export async function inHand(expertId: string): Promise<InHand> {
  const [men, requests, { most }] = await Promise.all([seeing(expertId), holding(expertId), cap()]);
  return { men, requests, most, full: men + (requests ?? 0) >= most };
}
/** May this man ask him for a time? Two new men at the very same moment can both get in; the next one can't. */
export async function takesHim(expertId: string, memberId: string): Promise<boolean> {
  if ((await op().query(`SELECT 1 FROM operational.bookings b WHERE b.expert_account_id = $1 AND b.member_account_id = $2 AND ${HIS} LIMIT 1`, [expertId, memberId])).rowCount) return true;
  return !(await inHand(expertId)).full;
}
/** For the clinical lead: each professional's own numbers, nothing about any man. */
export async function allInHand(me: Me): Promise<(InHand & { handle: string })[]> {
  if (!(await supervises(me.accountId))) return [];
  const who = (await op().query(`SELECT id, handle FROM operational.accounts WHERE role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL ORDER BY lower(handle)`)).rows;
  return Promise.all(who.map(async (w) => ({ handle: w.handle, ...(await inHand(w.id)) })));
}
