import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';

/**
 * F183 (N72, AD-03, MD-25) — an admin takes a staff role away. One admin is enough (operator, 25 Dec); giving a role is not here. OPERATIONAL store.
 * At once, in one step: he is signed out everywhere, off call, off shift, gets no more staff alerts, and the men who had a session with him
 * are told. His account stays, as a man's. The other admins are told, so one stolen account can't do it unnoticed.
 * A ticket he held goes back to the queue when its time runs out, as it does for anybody who goes silent.
 */
export const REASON_MOST = 300;
export const WAS: Record<string, string> = { admin: 'admin', moderator: 'moderator', expert: 'professional' };
export type Removal = { ok: true } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own_role' | 'changed' };

/** `was`: the role on his screen. If it is not his role any more, nothing happens. */
export async function takeRoleAway(admin: { accountId: string; role: string }, id: string, was: string, reason: string): Promise<Removal> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim();
  if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  if (id === admin.accountId) return { ok: false, reason: 'own_role' };
  const c = await getPool('operational').connect();
  let men: { member: string; day: string; time: string; confirmed: boolean }[] = [], others: string[] = [], handle = '';
  try {
    await c.query('BEGIN');
    // one at a time: of two admins who take each other's role at the same moment, only the first does. So an admin is always left.
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    const a = still ? (await c.query(`SELECT handle FROM operational.accounts WHERE id = $1 AND role = $2 AND role IN ('admin', 'moderator', 'expert') AND (role <> 'expert' OR expert_status = 'verified') FOR UPDATE`, [id, was])).rows[0] : null;
    if (!a) { await c.query('ROLLBACK'); return { ok: false, reason: still ? 'changed' : 'forbidden' }; }
    handle = a.handle;
    await c.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [id]);
    await c.query('INSERT INTO operational.role_removals (account_id, was, reason, removed_by) VALUES ($1, $2, $3, $4)', [id, was, why, admin.accountId]);
    await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [id]);
    await c.query('UPDATE operational.on_call SET active = false, is_backup = false WHERE account_id = $1', [id]);
    await c.query('UPDATE operational.staff_shifts SET ended_at = now() WHERE account_id = $1 AND ended_at IS NULL', [id]);
    await c.query('DELETE FROM operational.staff_alert_devices WHERE account_id = $1', [id]);
    await c.query('DELETE FROM operational.staff_alert_phones WHERE account_id = $1', [id]);
    men = (await c.query(
      `WITH open AS (SELECT id, status FROM operational.bookings WHERE expert_account_id = $1 AND status IN ('requested', 'confirmed') AND (starts_at IS NULL OR starts_at > now()) FOR UPDATE)
       UPDATE operational.bookings b SET status = 'declined', decided_at = now() FROM open o WHERE b.id = o.id RETURNING b.member_account_id AS member, b.day, b.time, o.status = 'confirmed' AS confirmed`, [id])).rows;
    others = (await c.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [admin.accountId])).rows.map((r) => r.id);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'role.taken_away', { accountId: id, was, reason: why.slice(0, 200) });
  void notify(id, 'System', lines.roleEnded(), null, 'roleEnded').catch(() => {});
  for (const o of others) void notify(o, 'System', lines.roleTaken(), null, 'roleTaken').catch(() => {});
  for (const m of men) void notify(m.member, 'Mentions', m.confirmed ? lines.bookingCalledOff(handle, m.day, m.time) : lines.bookingDeclined(handle), null, 'booking').catch(() => {});
  return { ok: true };
}
export interface Taken { handle: string; was: string; by: string | null; at: string; reason: string }
export async function rolesTaken(admin: { role: string }): Promise<Taken[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT a.handle, r.was, b.handle AS by, r.removed_at, r.reason FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id LEFT JOIN operational.accounts b ON b.id = r.removed_by ORDER BY r.removed_at DESC LIMIT 50`)).rows
    .map((r) => ({ handle: r.handle, was: WAS[r.was], by: r.by, at: r.removed_at.toISOString(), reason: r.reason }));
}
/** MD-25 and his data copy: his own only. Who did it is not said: he can write to the team. */
export async function myRoleEnded(me: string): Promise<{ was: string; at: string; reason: string }[]> {
  return (await getPool('operational').query('SELECT was, removed_at, reason FROM operational.role_removals WHERE account_id = $1 ORDER BY removed_at DESC', [me])).rows.map((r) => ({ was: WAS[r.was], at: r.removed_at.toISOString(), reason: r.reason }));
}
