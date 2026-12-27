import type { PoolClient } from 'pg';
import { getPool, inOne } from './db';
import { askRoleBack, type GivenRole } from './approvals';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { lines, notify, notifyIn } from './notifications';
import { log } from './log';

/**
 * F183 (N72, AD-03, MD-25) — an admin takes a staff role away. One admin is enough (operator, 25 Dec); giving a role is not here. OPERATIONAL store.
 * At once, in one step: he is signed out everywhere, off call, off shift, gets no more staff alerts, and the men who had a session with him
 * are told. His account stays, as a man's. The other admins are told, so one stolen account can't do it unnoticed.
 * A ticket he held goes back to the queue when its time runs out, as it does for anybody who goes silent.
 */
export const REASON_MOST = 300;
export const WAS: Record<string, string> = { admin: 'admin', moderator: 'moderator', expert: 'professional' };
export type Removal = { ok: true } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own_role' | 'changed' };

const OPEN = `status IN ('requested', 'confirmed') AND (starts_at IS NULL OR starts_at > now())`;
/**
 * L961: his sessions end, each in a step of its own with the line to its man. One that can't be saved stays open and stops neither the others
 * nor the end of the role; callOffLostSessions() below takes it up again.
 */
async function endSessions(c: PoolClient, id: string, handle: string): Promise<string[]> {
  const told: string[] = [];
  for (const { id: b, member } of (await c.query(`SELECT id, member_account_id AS member FROM operational.bookings WHERE expert_account_id = $1 AND ${OPEN} ORDER BY member_account_id, id`, [id])).rows) {
    await c.query('SAVEPOINT one');
    try {
      await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR KEY SHARE', [member]); // the man before his session, as his account goes
      const was = (await c.query(`SELECT day, time, status FROM operational.bookings WHERE id = $1 AND ${OPEN} FOR UPDATE`, [b])).rows[0];
      if (was) {
        await c.query(`UPDATE operational.bookings SET status = 'declined', decided_at = now() WHERE id = $1`, [b]);
        await notifyIn(c, [member], 'Mentions', was.status === 'confirmed' ? lines.bookingCalledOff(handle, was.day, was.time) : lines.bookingDeclined(handle), null, 'booking'); told.push(member);
      }
    } catch { await c.query('ROLLBACK TO SAVEPOINT one'); log.error('session_not_called_off', { count: 1 }); }
    await c.query('RELEASE SAVEPOINT one');
  }
  return told;
}
/** L963: a professional asks to delete the account: what men booked or asked for with him ends in that same step. What he booked himself, as a man, stays. */
export const endSessionsWith = async (c: PoolClient, id: string): Promise<string[]> => endSessions(c, id, (await c.query('SELECT handle FROM operational.accounts WHERE id = $1', [id])).rows[0]?.handle);
/** Every few minutes, with the step-backs: a session still open with somebody who is no checked professional any more (or is one again, but waits for his check), or who plans to delete the account. */
export async function callOffLostSessions(): Promise<void> {
  const left = (await getPool('operational').query(`SELECT DISTINCT a.id, a.handle FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id WHERE (a.role <> 'expert' OR a.expert_status <> 'verified' OR a.deletion_requested_at IS NOT NULL) AND ${OPEN} LIMIT 100`)).rows;
  for (const p of left) await inOne((c) => endSessions(c, p.id, p.handle)).catch(() => { log.error('session_not_called_off', { count: 1 }); });
}
/** Everything that ends with a staff role, in the caller's transaction and under its 'staff-roles' lock. The men who were told come back. */
export async function endStaffRole(c: PoolClient, id: string): Promise<string[]> {
  const { handle } = (await c.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1 RETURNING handle`, [id])).rows[0];
  await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [id]);
  await c.query('UPDATE operational.on_call SET active = false, is_backup = false WHERE account_id = $1', [id]);
  await c.query('UPDATE operational.staff_shifts SET ended_at = now() WHERE account_id = $1 AND ended_at IS NULL', [id]);
  await c.query('DELETE FROM operational.staff_alert_devices WHERE account_id = $1', [id]);
  await c.query('DELETE FROM operational.staff_alert_phones WHERE account_id = $1', [id]);
  const men = await endSessions(c, id, handle);
  await c.query('DELETE FROM operational.moderation_holds WHERE account_id = $1', [id]); // what he had taken is free for the others
  // L982: an older pause can never give back a role that ends now
  await c.query(`UPDATE operational.role_removals SET pause = 'ended', pause_done_at = now() WHERE account_id = $1 AND pause = 'open'`, [id]);
  // a pause or an undo window means nothing without the role
  await c.query('DELETE FROM operational.staff_step_backs WHERE account_id = $1 AND done_at IS NULL', [id]);
  return men;
}

type Admin = { accountId: string; role: string };
/** `was`: the role on his screen. If it is not his role any more, nothing happens. */
export const takeRoleAway = (admin: Admin, id: string, was: string, reason: string): Promise<Removal> => end(admin, id, was, reason, false);
/** MD-25 (L982): the same step, and it can be given back. No end date: an admin ends it. */
export const pauseModerator = (admin: Admin, id: string, reason: string): Promise<Removal> => end(admin, id, 'moderator', reason, true);
async function end(admin: Admin, id: string, was: string, reason: string, pause: boolean): Promise<Removal> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim();
  if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  if (id === admin.accountId) return { ok: false, reason: 'own_role' };
  const c = await getPool('operational').connect();
  let others: string[] = [];
  try {
    await c.query('BEGIN');
    // one at a time: of two admins who take each other's role at the same moment, only the first does. So an admin is always left.
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    const a = still ? (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = $2 AND role IN ('admin', 'moderator', 'expert') AND (role <> 'expert' OR expert_status = 'verified') FOR UPDATE`, [id, was])).rows[0] : null;
    if (!a) { await c.query('ROLLBACK'); return { ok: false, reason: still ? 'changed' : 'forbidden' }; }
    await endStaffRole(c, id);
    await c.query('INSERT INTO operational.role_removals (account_id, was, reason, removed_by, pause) VALUES ($1, $2, $3, $4, $5)', [id, was, why, admin.accountId, pause ? 'open' : null]);
    others = (await c.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [admin.accountId])).rows.map((r) => r.id);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, pause ? 'role.paused' : 'role.taken_away', pause ? { accountId: id, reason: why.slice(0, 200) } : { accountId: id, was, reason: why.slice(0, 200) });
  void (pause ? notify(id, 'System', lines.accessPaused(), null, 'accessPaused') : notify(id, 'System', lines.roleEnded(), null, 'roleEnded')).catch(() => {});
  for (const o of others) void (pause ? notify(o, 'System', lines.accessPausedBy(), null, 'accessPausedBy') : notify(o, 'System', lines.roleTaken(), null, 'roleTaken')).catch(() => {});
  return { ok: true };
}

/** Inside the caller's transaction and the 'staff-roles' lock: the role he had before the pause. False: he is leaving, or has a role. */
async function giveBack(c: PoolClient, admin: Admin, pauseId: string, id: string): Promise<boolean> {
  if (!(await c.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [id])).rowCount) return false;
  await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [id]); // a new session with the new role
  await c.query(`UPDATE operational.role_removals SET pause = 'back', pause_by = $2, pause_done_at = now() WHERE id = $1`, [pauseId, admin.accountId]);
  await notifyIn(c, [id], 'System', lines.accessBack(), null, 'accessBack');
  return true;
}
/** Back: only an admin who did not pause him, as two people agreed to give him the role. An admin alone may end the role instead, as for every role. */
export async function endPause(admin: Admin, pauseId: string, outcome: 'back' | 'ended', reason: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own' | 'gone' | 'no_such' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  const c = await getPool('operational').connect(); let r;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    r = still ? (await c.query(`SELECT r.account_id, r.removed_by FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id WHERE r.id = $1 AND r.pause = 'open' AND a.role = 'member' FOR UPDATE OF r`, [pauseId])).rows[0] : null;
    const no = !still ? 'forbidden' : !r ? 'gone' : outcome === 'back' && r.removed_by === admin.accountId ? 'own' : null;
    if (no) { await c.query('ROLLBACK'); return { ok: false, reason: no }; }
    if (outcome === 'ended') {
      await c.query(`UPDATE operational.role_removals SET pause = 'ended', pause_by = $2, pause_done_at = now() WHERE id = $1`, [pauseId, admin.accountId]);
      await c.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by) VALUES ($1, 'moderator', $2, $3)`, [r.account_id, why, admin.accountId]);
      await notifyIn(c, [r.account_id], 'System', lines.roleEnded(), null, 'roleEnded');
    } else {
      if (!(await giveBack(c, admin, pauseId, r.account_id))) { await c.query('ROLLBACK'); return { ok: false, reason: 'no_such' }; }
      // a second look that waits has its answer now
      await c.query(`UPDATE operational.role_removals SET look_outcome = 'changes', look_reason = $2, look_by = $3, look_decided_at = now() WHERE id = $1 AND look_at IS NOT NULL AND look_outcome IS NULL`, [pauseId, why, admin.accountId]);
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, outcome === 'back' ? 'role.given_back' : 'role.taken_away', outcome === 'back' ? { accountId: r.account_id, reason: why.slice(0, 200) } : { accountId: r.account_id, was: 'moderator', reason: why.slice(0, 200) });
  return { ok: true };
}
/** what he wrote when he asked for a second look; null when it can't be read just now */
const said = (b: Buffer | null) => { try { return b ? decryptField(b) : null; } catch { return null; } };
export interface Taken { id: string; handle: string; was: string; by: string | null; at: string; reason: string; pause?: 'open' | 'back' | 'ended'; mine: boolean; look: { words: string | null; at: string; mine: boolean; outcome: Look | null; answer: string | null; answeredBy: string | null } | null }
export type Look = 'stays' | 'changes';
export async function rolesTaken(admin: { accountId: string; role: string }): Promise<Taken[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT r.*, a.handle, b.handle AS by, l.handle AS answered_by FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id LEFT JOIN operational.accounts b ON b.id = r.removed_by LEFT JOIN operational.accounts l ON l.id = r.look_by
      ORDER BY (r.look_at IS NOT NULL AND r.look_outcome IS NULL) DESC, (r.pause = 'open') IS TRUE DESC, r.removed_at DESC LIMIT 50`)).rows
    .map((r) => ({ id: r.id, handle: r.handle, was: WAS[r.was], by: r.by, at: r.removed_at.toISOString(), reason: r.reason, pause: r.pause ?? undefined, mine: r.removed_by === admin.accountId,
      look: r.look_at ? { words: said(r.look_enc), at: r.look_at.toISOString(), mine: r.removed_by === admin.accountId, outcome: r.look_outcome, answer: r.look_reason, answeredBy: r.answered_by } : null }));
}
export interface Ended { id: string; was: string; at: string; reason: string; pause?: 'open' | 'back' | 'ended'; pauseDone?: string; asked: { words: string | null; at: string } | null; answer: { outcome: Look; reason: string; at: string } | null }
/** PR-47, MD-25 and his data copy: his own only. Who did it is not said: he can write to the team. */
export async function myRoleEnded(me: string): Promise<Ended[]> {
  return (await getPool('operational').query('SELECT * FROM operational.role_removals WHERE account_id = $1 ORDER BY removed_at DESC', [me])).rows.map((r) => ({
    id: r.id, was: WAS[r.was], at: r.removed_at.toISOString(), reason: r.reason, pause: r.pause ?? undefined, pauseDone: r.pause_done_at?.toISOString(), asked: r.look_at ? { words: said(r.look_enc), at: r.look_at.toISOString() } : null,
    answer: r.look_outcome ? { outcome: r.look_outcome, reason: r.look_reason, at: r.look_decided_at.toISOString() } : null }));
}

/** F189 (PR-47). Once for each removal, and never by anybody but him. */
export const LOOK_MOST = 600;
export async function askLook(me: string, id: string, words: string): Promise<boolean> {
  const text = words.trim(); if (!text || text.length > LOOK_MOST) return false;
  const op = getPool('operational');
  if (!(await op.query('UPDATE operational.role_removals SET look_enc = $3, look_at = now() WHERE id = $1 AND account_id = $2 AND look_at IS NULL AND (pause IS NULL OR pause = \'open\')', [id, me, encryptField(text)])).rowCount) return false;
  await auditEvent(me, 'role.look_asked', { removal: id });
  for (const a of (await op.query(`SELECT a.id FROM operational.accounts a WHERE a.role = 'admin' AND a.deletion_requested_at IS NULL AND a.id IS DISTINCT FROM (SELECT removed_by FROM operational.role_removals WHERE id = $1)`, [id])).rows) void notify(a.id, 'System', lines.lookAsked(), null, 'lookAsked').catch(() => {});
  return true;
}
/**
 * An admin who did not take the role away answers. "Changes" gives nothing back by itself: a moderator or admin role is asked for and needs
 * yet another admin (AD-02); a professional goes back to the list where a person checks his papers, and opens nothing until then.
 */
export async function answerLook(admin: { accountId: string; role: string }, id: string, outcome: Look, reason: string): Promise<{ ok: true; next: 'none' | 'approval' | 'check' | 'back' } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own' | 'gone' | 'already' | 'no_such' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  const c = await getPool('operational').connect(); let r, log = async () => {};
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    r = still ? (await c.query('SELECT r.account_id, r.was, r.pause, r.removed_by, a.handle, a.role FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id WHERE r.id = $1 AND r.look_at IS NOT NULL AND r.look_outcome IS NULL FOR UPDATE OF r', [id])).rows[0] : null;
    const no = !still ? 'forbidden' : !r ? 'gone' : r.removed_by === admin.accountId ? 'own' : null;
    if (no) { await c.query('ROLLBACK'); return { ok: false, reason: no }; }
    await c.query('UPDATE operational.role_removals SET look_outcome = $2, look_reason = $3, look_by = $4, look_decided_at = now() WHERE id = $1', [id, outcome, why, admin.accountId]);
    // L847: "changes" is saved, and he is told, only with what gives the role back; when that can't be, nothing is saved and the admin reads why
    if (outcome === 'changes' && r.pause === 'open' && !(await giveBack(c, admin, id, r.account_id))) { await c.query('ROLLBACK'); return { ok: false, reason: 'no_such' }; }
    if (outcome === 'changes' && r.was !== 'expert' && r.pause !== 'open') {
      const back = await askRoleBack(c, admin, r.account_id, r.was as GivenRole, `After a second look: ${why}`.slice(0, REASON_MOST));
      if (!back.ok) { await c.query('ROLLBACK'); return { ok: false, reason: back.reason === 'already' ? 'already' : 'no_such' }; } log = back.log;
    }
    if (outcome === 'changes' && r.was === 'expert' && !(await c.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'pending' WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [r.account_id])).rowCount) { await c.query('ROLLBACK'); return { ok: false, reason: 'no_such' }; }
    await notifyIn(c, [r.account_id], 'System', lines.lookAnswered(), null, 'lookAnswered');
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'role.look_answered', { removal: id, outcome, reason: why.slice(0, 200) });
  await log();
  if (outcome === 'changes' && r.pause === 'open') { await auditEvent(admin.accountId, 'role.given_back', { accountId: r.account_id, reason: why.slice(0, 200) }); return { ok: true, next: 'back' }; }
  if (outcome !== 'changes') return { ok: true, next: 'none' };
  if (r.was === 'expert') return { ok: true, next: 'check' };
  return { ok: true, next: 'approval' };
}
export async function looksWaiting(): Promise<number> { return (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.role_removals WHERE look_at IS NOT NULL AND look_outcome IS NULL')).rows[0].n; }
