import type { PoolClient } from 'pg';
import { getPool } from './db';
import { askRole } from './approvals';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { addNewerPaper } from './experts';
import { lines, notify } from './notifications';
import { log } from './log';
import { tellAskers } from './questions-left';
import { finishing } from './shutdown';
import { tellWorkLeft } from './work-left';

/**
 * F183 (N72, AD-03, MD-25) — an admin takes a staff role away. One admin is enough (operator, 25 Dec); giving a role is not here. OPERATIONAL store.
 * At once, in one step: he is signed out everywhere, off call, off shift, gets no more staff alerts, and the men who had a session with him
 * are told. His account stays, as a man's. The other admins are told, so one stolen account can't do it unnoticed.
 * A ticket he held goes back to the queue when its time runs out, as it does for anybody who goes silent.
 */
export const REASON_MOST = 300;
export const WAS: Record<string, string> = { admin: 'admin', moderator: 'moderator', expert: 'professional' };
/** F359 (PR-47, MD-25, AD-05): the role ends, stops for now, or stops because his registration lapsed. All three close the staff side at once in the same way; they differ in the way back. */
export const STOPS = ['ended', 'paused', 'lapsed'] as const;
export type Stop = (typeof STOPS)[number];
export type Removal = { ok: true } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own_role' | 'changed' };

type Man = { member: string; day: string; time: string; confirmed: boolean };
/** the ones who counted on him: men with a session, professionals who booked time with him as the clinical lead, the lead he booked time with, colleagues whose shift he would take, and colleagues who would take his (F473) */
type Left = { men: Man[]; booked: string[]; lead: string[]; asked: string[]; taking: string[]; /** planned shifts that came off with him (F492) */ shifts: number };
export const NOBODY: Left = { men: [], booked: [], lead: [], asked: [], taking: [], shifts: 0 };
/** Everything that ends with a staff role, in the caller's transaction and under its 'staff-roles' lock. The men whose session it ends come back, to be told. */
export async function endStaffRole(c: PoolClient, id: string): Promise<Left> {
  const left = await stopStaffWork(c, id); // first: the database ends the clinical lead's job, and the times booked with him, as soon as the role goes
  await c.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [id]);
  await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [id]);
  return left;
}
/** What he was counted on for, without the role itself: also when he asks for his account to be deleted (F461), where a change of mind gives him back his role. */
export async function stopStaffWork(c: PoolClient, id: string): Promise<Left> {
  await c.query('UPDATE operational.on_call SET active = false, is_backup = false WHERE account_id = $1', [id]);
  await c.query('UPDATE operational.staff_shifts SET ended_at = now() WHERE account_id = $1 AND ended_at IS NULL', [id]);
  const AHEAD = `FROM operational.rota_shifts s WHERE s.id = w.shift_id AND w.ended_at IS NULL AND s.taken_off_at IS NULL AND s.starts_at > now()`;
  const taking = (await c.query(`SELECT DISTINCT w.taken_by AS id FROM operational.rota_swaps w WHERE w.asked_by = $1 AND w.taken_by IS NOT NULL AND EXISTS (SELECT 1 ${AHEAD})`, [id])).rows; // before his shifts go
  // F459: hours he was planned for are covered by nobody now, and the plan must say so. The hours he worked stay his.
  const shifts = (await c.query('UPDATE operational.rota_shifts SET taken_off_at = now() WHERE account_id = $1 AND taken_off_at IS NULL AND starts_at >= now()', [id])).rowCount ?? 0;
  await c.query('UPDATE operational.rota_shifts SET ends_at = now() WHERE account_id = $1 AND taken_off_at IS NULL AND starts_at < now() AND ends_at > now()', [id]);
  const asked = (await c.query(`UPDATE operational.rota_swaps w SET taken_by = NULL, taken_at = NULL ${AHEAD} AND w.taken_by = $1 RETURNING w.asked_by AS id`, [id])).rows;
  await c.query('DELETE FROM operational.staff_alert_devices WHERE account_id = $1', [id]);
  await c.query('DELETE FROM operational.staff_alert_phones WHERE account_id = $1', [id]);
  const men = (await c.query(
    `WITH open AS (SELECT id, status FROM operational.bookings WHERE expert_account_id = $1 AND status IN ('requested', 'confirmed') AND (starts_at IS NULL OR starts_at > now()) FOR UPDATE)
     UPDATE operational.bookings b SET status = 'declined', decided_at = now() FROM open o WHERE b.id = o.id RETURNING b.member_account_id AS member, b.day, b.time, o.status = 'confirmed' AS confirmed`, [id])).rows;
  // a pause or an undo window means nothing without the role
  await c.query('DELETE FROM operational.staff_step_backs WHERE account_id = $1 AND done_at IS NULL', [id]);
  // F470 (N48): support times ahead. The clinical lead's go with him; one he booked with the lead is free for somebody else
  const booked = (await c.query('SELECT DISTINCT booked_by AS id FROM operational.supervision_times WHERE supervisor_id = $1 AND booked_by IS NOT NULL AND starts_at > now()', [id])).rows;
  await c.query('DELETE FROM operational.supervisors WHERE account_id = $1', [id]);
  const lead = (await c.query('UPDATE operational.supervision_times SET booked_by = NULL, booked_at = NULL WHERE booked_by = $1 AND starts_at > now() RETURNING supervisor_id AS id', [id])).rows;
  return { men, booked: booked.map((r) => r.id), lead: lead.map((r) => r.id), asked: [...new Set(asked.map((r) => r.id as string))], taking: taking.map((r) => r.id), shifts };
}
/** everybody who counted on him, once the change is saved. `id` is his: men may have asked him something (F475) */
export function tellLeft({ men, booked, lead, asked, taking, shifts }: Left, handle: string, id: string): void {
  void finishing(tellAskers(id)).catch(() => { log.error('tell_askers_failed', {}); });
  void finishing(tellWorkLeft(id, shifts)).catch(() => { log.error('tell_work_left_failed', {}); });
  tellMen(men, handle);
  for (const id of booked) void notify(id, 'System', lines.supervisionEnded(), null, 'supervisionEnded').catch(() => {});
  for (const id of lead) void notify(id, 'System', lines.supervisionTime(), null, 'supervisionTime').catch(() => {});
  for (const id of asked) void notify(id, 'System', lines.rotaSwapOpen(), null, 'rotaSwapOpen').catch(() => {});
  for (const id of taking) void notify(id, 'System', lines.rotaSwapGone(), null, 'rotaSwapGone').catch(() => {});
}
const tellMen = (men: Man[], handle: string) => { for (const m of men) void notify(m.member, 'Mentions', m.confirmed ? lines.bookingCalledOff(handle, m.day, m.time) : lines.bookingDeclined(handle), null, 'booking').catch(() => {}); };

/** `was`: the role on his screen. If it is not his role any more, nothing happens. */
export async function takeRoleAway(admin: { accountId: string; role: string }, id: string, was: string, reason: string, kind: Stop = 'ended'): Promise<Removal> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim();
  if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  if (id === admin.accountId) return { ok: false, reason: 'own_role' };
  if (kind === 'lapsed' && was !== 'expert') return { ok: false, reason: 'changed' }; // only a professional has a registration
  const c = await getPool('operational').connect();
  let left: Left = NOBODY, others: string[] = [], handle = '';
  try {
    await c.query('BEGIN');
    // one at a time: of two admins who take each other's role at the same moment, only the first does. So an admin is always left.
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    const a = still ? (await c.query(`SELECT handle FROM operational.accounts WHERE id = $1 AND role = $2 AND role IN ('admin', 'moderator', 'expert') AND (role <> 'expert' OR expert_status = 'verified') FOR UPDATE`, [id, was])).rows[0] : null;
    if (!a) { await c.query('ROLLBACK'); return { ok: false, reason: still ? 'changed' : 'forbidden' }; }
    handle = a.handle;
    left = await endStaffRole(c, id);
    await c.query('INSERT INTO operational.role_removals (account_id, was, reason, removed_by, kind) VALUES ($1, $2, $3, $4, $5)', [id, was, why, admin.accountId, kind]);
    others = (await c.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [admin.accountId])).rows.map((r) => r.id);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'role.taken_away', { accountId: id, was, reason: why.slice(0, 200), ...(kind === 'ended' ? {} : { kind }) });
  void notify(id, 'System', kind === 'ended' ? lines.roleEnded() : lines.roleStopped(), null, 'roleEnded').catch(() => {});
  for (const o of others) void notify(o, 'System', lines.roleTaken(), null, 'roleTaken').catch(() => {});
  tellLeft(left, handle, id);
  return { ok: true };
}
/** what he wrote when he asked for a second look; null when it can't be read just now */
const said = (b: Buffer | null) => { try { return b ? decryptField(b) : null; } catch { return null; } };
/** how a stop was lifted. Nothing opens by it alone. */
export type Back = { how: 'lifted' | 'paper'; at: string; reason: string | null } | null;
const back = (r: { back_at: Date | null; back_how: 'lifted' | 'paper'; back_reason: string | null }): Back => (r.back_at ? { how: r.back_how, at: r.back_at.toISOString(), reason: r.back_reason } : null);
export interface Taken { id: string; handle: string; was: string; by: string | null; at: string; reason: string; kind: Stop; back: Back; canLift: boolean; look: { words: string | null; at: string; mine: boolean; outcome: Look | null; answer: string | null; answeredBy: string | null } | null }
export type Look = 'stays' | 'changes';
export const TAKEN_PAGE = 50;
export async function rolesTaken(admin: { accountId: string; role: string }, most = TAKEN_PAGE): Promise<Taken[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT r.*, a.handle, a.role AS now, b.handle AS by, l.handle AS answered_by FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id LEFT JOIN operational.accounts b ON b.id = r.removed_by LEFT JOIN operational.accounts l ON l.id = r.look_by
      ORDER BY (r.look_at IS NOT NULL AND r.look_outcome IS NULL AND r.back_at IS NULL) DESC, r.removed_at DESC, r.id LIMIT $1`, [most])).rows
    .map((r) => ({ id: r.id, handle: r.handle, was: WAS[r.was], by: r.by, at: r.removed_at.toISOString(), reason: r.reason, kind: r.kind, back: back(r),
      canLift: r.kind !== 'ended' && !r.back_at && r.look_outcome !== 'changes' && r.now === 'member' && r.account_id !== admin.accountId,
      look: r.look_at ? { words: said(r.look_enc), at: r.look_at.toISOString(), mine: r.removed_by === admin.accountId, outcome: r.look_outcome, answer: r.look_reason, answeredBy: r.answered_by } : null }));
}
export interface Ended { id: string; was: string; at: string; reason: string; kind: Stop; back: Back; canSendPaper: boolean; asked: { words: string | null; at: string } | null; answer: { outcome: Look; reason: string; at: string } | null }
/** PR-47, MD-25 and his data copy: his own only. Who did it is not said: he can write to the team. */
export async function myRoleEnded(me: string): Promise<Ended[]> {
  return (await getPool('operational').query('SELECT r.*, a.role AS now FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id WHERE r.account_id = $1 ORDER BY r.removed_at DESC', [me])).rows.map((r) => ({
    id: r.id, was: WAS[r.was], at: r.removed_at.toISOString(), reason: r.reason, kind: r.kind, back: back(r), canSendPaper: r.kind === 'lapsed' && !r.back_at && r.look_outcome !== 'changes' && r.now === 'member', asked: r.look_at ? { words: said(r.look_enc), at: r.look_at.toISOString() } : null,
    answer: r.look_outcome ? { outcome: r.look_outcome, reason: r.look_reason, at: r.look_decided_at.toISOString() } : null }));
}

/** F189 (PR-47). Once for each removal, and never by anybody but him. */
export const LOOK_MOST = 600;
export async function askLook(me: string, id: string, words: string): Promise<boolean> {
  const text = words.trim(); if (!text || text.length > LOOK_MOST) return false;
  const op = getPool('operational');
  if (!(await op.query('UPDATE operational.role_removals SET look_enc = $3, look_at = now() WHERE id = $1 AND account_id = $2 AND look_at IS NULL AND back_at IS NULL', [id, me, encryptField(text)])).rowCount) return false;
  await auditEvent(me, 'role.look_asked', { removal: id });
  for (const a of (await op.query(`SELECT a.id FROM operational.accounts a WHERE a.role = 'admin' AND a.deletion_requested_at IS NULL AND a.id IS DISTINCT FROM (SELECT removed_by FROM operational.role_removals WHERE id = $1)`, [id])).rows) void notify(a.id, 'System', lines.lookAsked(), null, 'lookAsked').catch(() => {});
  return true;
}
/**
 * An admin who did not take the role away answers. "Changes" gives nothing back by itself: a moderator or admin role is asked for and needs
 * yet another admin (AD-02); a professional goes back to the list where a person checks his papers, and opens nothing until then.
 */
export async function answerLook(admin: { accountId: string; role: string }, id: string, outcome: Look, reason: string): Promise<{ ok: true; next: 'none' | 'approval' | 'check' } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'own' | 'gone' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  const c = await getPool('operational').connect(); let r;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    r = still ? (await c.query('SELECT r.account_id, r.was, r.removed_by, a.handle, a.role FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id WHERE r.id = $1 AND r.look_at IS NOT NULL AND r.look_outcome IS NULL AND r.back_at IS NULL FOR UPDATE OF r', [id])).rows[0] : null;
    const no = !still ? 'forbidden' : !r ? 'gone' : r.removed_by === admin.accountId ? 'own' : null;
    if (no) { await c.query('ROLLBACK'); return { ok: false, reason: no }; }
    await c.query('UPDATE operational.role_removals SET look_outcome = $2, look_reason = $3, look_by = $4, look_decided_at = now() WHERE id = $1', [id, outcome, why, admin.accountId]);
    if (outcome === 'changes' && r.was === 'expert') await c.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'pending' WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [r.account_id]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'role.look_answered', { removal: id, outcome, reason: why.slice(0, 200) });
  void notify(r.account_id, 'System', lines.lookAnswered(), null, 'lookAnswered').catch(() => {});
  if (outcome !== 'changes') return { ok: true, next: 'none' };
  if (r.was === 'expert') return { ok: true, next: 'check' };
  await askRole(admin, r.handle, r.was, `After a second look: ${why}`.slice(0, REASON_MOST));
  return { ok: true, next: 'approval' };
}
export async function looksWaiting(): Promise<number> { return (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.role_removals WHERE look_at IS NOT NULL AND look_outcome IS NULL AND back_at IS NULL')).rows[0].n; }

/**
 * F359: an admin lifts a pause or a lapse. Any admin but the person himself, also the one who set it. It gives nothing back by itself, as with a second
 * look: a moderator or admin role is asked for and needs another admin (AD-02), a professional is checked by a person first.
 */
export async function liftStop(admin: { accountId: string; role: string }, id: string, reason: string): Promise<{ ok: true; next: 'approval' | 'check' } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'gone' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  const c = await getPool('operational').connect(); let r;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const still = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [admin.accountId])).rowCount;
    r = still ? (await c.query(`SELECT r.account_id, r.was, a.handle FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id
      WHERE r.id = $1 AND r.kind <> 'ended' AND r.back_at IS NULL AND r.look_outcome IS DISTINCT FROM 'changes' AND a.role = 'member' AND a.deletion_requested_at IS NULL AND a.id <> $2 FOR UPDATE`, [id, admin.accountId])).rows[0] : null;
    if (!r) { await c.query('ROLLBACK'); return { ok: false, reason: still ? 'gone' : 'forbidden' }; }
    await c.query(`UPDATE operational.role_removals SET back_at = now(), back_by = $2, back_how = 'lifted', back_reason = $3 WHERE id = $1`, [id, admin.accountId, why]);
    if (r.was === 'expert') await waitForCheck(c, r.account_id);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'role.stop_lifted', { removal: id, reason: why.slice(0, 200) });
  void notify(r.account_id, 'System', lines.stopLifted(), null, 'roleEnded').catch(() => {});
  if (r.was === 'expert') return { ok: true, next: 'check' };
  await askRole(admin, r.handle, r.was, `The pause is over: ${why}`.slice(0, REASON_MOST));
  return { ok: true, next: 'approval' };
}
/** back on the list a person works through; verified by nobody yet */
const waitForCheck = async (c: PoolClient, id: string) => {
  await c.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'pending' WHERE id = $1`, [id]);
  await c.query('UPDATE operational.expert_profiles SET submitted_at = now() WHERE account_id = $1', [id]);
};
/** F359: his registration lapsed and he has a newer paper. The paper, the end of the stop and his place on the list land together or not at all. */
export async function sendLapsedPaper(me: string, id: string, name: string, buf: Buffer): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await addNewerPaper(me, name, buf, async (c) => {
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const mine = (await c.query(`UPDATE operational.role_removals r SET back_at = now(), back_how = 'paper' FROM operational.accounts a
      WHERE r.id = $1 AND r.account_id = $2 AND a.id = r.account_id AND a.role = 'member' AND a.deletion_requested_at IS NULL AND r.kind = 'lapsed' AND r.back_at IS NULL AND r.look_outcome IS DISTINCT FROM 'changes'`, [id, me])).rowCount;
    if (mine) await waitForCheck(c, me);
    return mine ? null : 'not_lapsed';
  });
  if (!r.ok) return r;
  await auditEvent(me, 'role.lapsed_paper', { removal: id });
  return { ok: true };
}
