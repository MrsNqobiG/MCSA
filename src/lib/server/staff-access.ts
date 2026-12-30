import { getPool } from './db';
import { auditEvent } from './audit';
import { recordStaffRead } from './staff-read';
import { lines, notify } from './notifications';

/** F171 (AD-03, AD-05) — who holds a staff role, and whose registration is due to be looked up again. OPERATIONAL + the audit log's times. Admins only. */
export const RECHECK_MONTHS = 6; // the list, PR-05
/** Stand-in: a role nobody has used for this long is worth asking about */
export const QUIET_DAYS = 90;
export type Found = 'same' | 'changed' | 'missing';
const LAST = `greatest((SELECT max(d.decided_at) FROM operational.verification_decisions d WHERE d.account_id = a.id AND d.decision = 'verified'), (SELECT max(k.checked_at) FROM operational.register_checks k WHERE k.account_id = a.id))`;
/** SQL: he sent a newer paper after that (F347) */
const NEWER = `EXISTS (SELECT 1 FROM operational.expert_credentials n WHERE n.account_id = a.id AND n.kind = 'renewal' AND n.uploaded_at > COALESCE(${LAST}, '-infinity'))`;
/** SQL: this verified professional's registration is due. `a` is his account */
export const RECHECK_DUE = `a.role = 'expert' AND a.expert_status = 'verified' AND (COALESCE(${LAST}, '-infinity') <= now() - interval '${RECHECK_MONTHS} months' OR ${NEWER})`;

export interface StaffRow { id: string; handle: string; role: string; secondStep: boolean; since: string; lastUsed: string | null; quiet: boolean; check: { on: string | null; due: boolean; result: Found | null; note: string | null; hasNumber: boolean; paper: { id: string; on: string; fresh: boolean } | null } | null }
export async function staffWithAccess(admin: { accountId: string; role: string }): Promise<StaffRow[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  const { rows } = await getPool('operational').query(
    `SELECT a.id, a.handle, a.role, a.created_at, a.mfa_enrolled_at IS NOT NULL AS mfa, ${LAST} AS checked, ${RECHECK_DUE} AS due, k.result, k.note, p.registration_number_enc IS NOT NULL AS has_number, n.id AS paper, n.uploaded_at AS paper_on, ${NEWER} AS fresh
       FROM operational.accounts a LEFT JOIN operational.expert_profiles p ON p.account_id = a.id LEFT JOIN operational.expert_credentials n ON n.account_id = a.id AND n.kind = 'renewal'
       LEFT JOIN LATERAL (SELECT result, note FROM operational.register_checks x WHERE x.account_id = a.id ORDER BY x.checked_at DESC LIMIT 1) k ON true
      WHERE a.deletion_requested_at IS NULL AND (a.role IN ('moderator', 'admin') OR (a.role = 'expert' AND a.expert_status = 'verified'))
      ORDER BY due DESC, a.role, lower(a.handle) LIMIT 500`);
  const used = new Map((await getPool('audit').query('SELECT actor, max(at) AS at FROM audit.log WHERE actor = ANY($1) GROUP BY actor', [rows.map((r) => r.id)])).rows.map((r) => [r.actor as string, r.at as Date]));
  await auditEvent(admin.accountId, 'access.list_viewed', {});
  await recordStaffRead(admin, rows.filter((r) => r.role === 'expert').map((r) => r.id), 'expert_file');
  return rows.map((r) => {
    const last = used.get(r.id) ?? null;
    return { id: r.id, handle: r.handle, role: r.role, secondStep: r.mfa, since: r.created_at.toISOString(), lastUsed: last?.toISOString() ?? null,
      quiet: (last ?? (r.created_at as Date)).getTime() < Date.now() - QUIET_DAYS * 86_400_000,
      check: r.role === 'expert' ? { on: r.checked?.toISOString() ?? null, due: r.due, result: r.result ?? null, note: r.note ?? null, hasNumber: r.has_number, paper: r.paper ? { id: r.paper, on: r.paper_on.toISOString(), fresh: r.fresh } : null } : null };
  });
}
/** What an admin found on the register. Only when a check is due, so two admins never both write one */
export async function recordRecheck(admin: { accountId: string; role: string }, expertId: string, result: Found, note: string): Promise<{ ok: true } | { ok: false; reason: 'not_due' | 'note_required' }> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  if (!note.trim() || note.trim().length > 300) return { ok: false, reason: 'note_required' };
  const c = await getPool('operational').connect();
  let done = false;
  try {
    await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [expertId]);
    done = !!(await c.query(`INSERT INTO operational.register_checks (account_id, checked_by, result, note, note_shown) SELECT a.id, $2, $3, $4, true FROM operational.accounts a WHERE a.id = $1 AND ${RECHECK_DUE}`, [expertId, admin.accountId, result, note.trim()])).rowCount;
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (!done) return { ok: false, reason: 'not_due' };
  await auditEvent(admin.accountId, 'expert.rechecked', { accountId: expertId, result }); // never the note
  void notify(expertId, 'System', lines.registerChecked(), null, 'registerChecked').catch(() => {}); // F488: what was found is on his page, never in the line
  return { ok: true };
}
/** PR-05 (F253): his own. When his registration was last looked up, what was found, and when the next look is due. Nothing he sends changes it. */
export interface MyCheck { on: string | null; next: string | null; due: boolean; result: Found | null; note: string | null; paper: { on: string; waits: boolean } | null }
export async function myRecheck(me: string): Promise<MyCheck | null> {
  const r = (await getPool('operational').query(
    `SELECT ${LAST} AS checked, ${LAST} + interval '${RECHECK_MONTHS} months' AS next, ${RECHECK_DUE} AS due, k.result, CASE WHEN k.note_shown THEN k.note END AS note, (SELECT uploaded_at FROM operational.expert_credentials n WHERE n.account_id = a.id AND n.kind = 'renewal') AS paper_on, ${NEWER} AS fresh FROM operational.accounts a
       LEFT JOIN LATERAL (SELECT result, note, note_shown FROM operational.register_checks x WHERE x.account_id = a.id ORDER BY x.checked_at DESC LIMIT 1) k ON true WHERE a.id = $1 AND a.role = 'expert' AND a.expert_status = 'verified'`, [me])).rows[0];
  return r ? { on: r.checked?.toISOString() ?? null, next: r.next?.toISOString() ?? null, due: r.due, result: r.result ?? null, note: r.note ?? null, paper: r.paper_on ? { on: r.paper_on.toISOString(), waits: r.fresh } : null } : null;
}
/** s23: the checks on his own registration */
export async function recheckExport(me: string): Promise<{ on: string; result: Found; note: string }[]> {
  return (await getPool('operational').query('SELECT checked_at, result, note FROM operational.register_checks WHERE account_id = $1 ORDER BY checked_at', [me])).rows.map((r) => ({ on: r.checked_at.toISOString(), result: r.result, note: r.note }));
}
