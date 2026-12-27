import type { PoolClient, QueryResult } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { LOG_ROLES, markOf } from './log-viewer';
import { lines, notify, notifyIn } from './notifications';

/**
 * F188 (AD-02) — two-person approvals: one admin asks, a different admin decides. Three things need it: the job of supervising the professionals, giving a staff role (moderator
 * or admin; a professional is checked at /verify), and the name behind a mark in the log. OPERATIONAL store. The database refuses a
 * yes by the one who asked too (migration 0107). Every check is made again at the moment of the yes, not only when it was asked.
 */
export const REASON_MOST = 300, OPEN_DAYS = 7, NAME_HOURS = 24; // stand-ins
export type GivenRole = 'admin' | 'moderator';
type Ask = (text: string, values: unknown[]) => Promise<QueryResult>;
type Me = { accountId: string; role: string };
export type No = { ok: false; reason: 'forbidden' | 'bad_reason' | 'no_such' | 'already' | 'gone' | 'own_request' | 'about_you' | 'taken' };
export type Answer = { ok: true } | No;
const no = (reason: No['reason']): No => ({ ok: false, reason });
const LIVE = `outcome IS NULL AND asked_at > now() - interval '${OPEN_DAYS} days'`;
const ADMIN = `SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`;
const words = (s: string) => { const t = s.trim(); return t && t.length <= REASON_MOST ? t : null; };

/** One change to roles at a time, by somebody who is an admin at that moment (the same lock as takeRoleAway). */
async function asAdmin<T>(me: Me, run: (q: Ask) => Promise<T | No>): Promise<T | No> {
  if (me.role !== 'admin') return no('forbidden');
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
    const out = (await c.query(ADMIN, [me.accountId])).rowCount ? await run((t, v) => c.query(t, v)) : no('forbidden');
    await c.query('COMMIT'); return out;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
export const tellAdmins = async (but: string) => { for (const r of (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [but])).rows) void notify(r.id, 'System', lines.approvalAsked(), null, 'approvalAsked').catch(() => {}); };

type Kind = 'give_role' | 'name_mark' | 'supervision';
/** One thing asked, in the caller's step and under its 'staff-roles' lock. */
async function askIn(q: Ask, me: Me, kind: Kind, subject: string, role: GivenRole | null, mark: string | null, reason: string): Promise<{ id: string } | No> {
  if ((await q(`SELECT 1 FROM operational.approvals WHERE subject_id = $1 AND kind = $2 AND ${LIVE}`, [subject, kind])).rowCount) return no('already');
  if (kind === 'give_role' && !(await q(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [subject])).rowCount) return no('no_such');
  if (kind === 'supervision' && (await q('SELECT 1 FROM operational.supervisors', [])).rowCount) return no('taken');
  return { id: (await q('INSERT INTO operational.approvals (kind, subject_id, role, mark, reason, asked_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [kind, subject, role, mark, reason, me.accountId])).rows[0].id as string };
}
const auditAsk = (me: Me, request: string, kind: Kind, role: GivenRole | null, reason: string) => auditEvent(me.accountId, 'approval.asked', { request, kind, ...(role ? { role } : {}), reason: reason.slice(0, 200) });
async function ask(me: Me, kind: Kind, subject: string, role: GivenRole | null, mark: string | null, reason: string): Promise<Answer> {
  const got = await asAdmin(me, (q) => askIn(q, me, kind, subject, role, mark, reason));
  if (!('id' in got)) return got;
  await auditAsk(me, got.id, kind, role, reason);
  await tellAdmins(me.accountId); return { ok: true };
}
/** L847: a second look that gives the role back (role-removal.ts), in that answer's own step. The same role already waiting for an admin is a yes too. Call `log` after the step is saved. */
export async function askRoleBack(c: PoolClient, me: Me, subject: string, role: GivenRole, reason: string): Promise<{ ok: true; log: () => Promise<void> } | No> {
  const got = await askIn((t, v) => c.query(t, v), me, 'give_role', subject, role, null, reason);
  if (!('id' in got)) return got.reason === 'already' && (await c.query(`SELECT 1 FROM operational.approvals WHERE subject_id = $1 AND kind = 'give_role' AND role = $2 AND ${LIVE}`, [subject, role])).rowCount ? { ok: true, log: async () => {} } : got;
  await notifyIn(c, (await c.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [me.accountId])).rows.map((r) => r.id), 'System', lines.approvalAsked(), null, 'approvalAsked');
  return { ok: true, log: () => auditAsk(me, got.id, 'give_role', role, reason) };
}
/** Ask for a role for a man who is a member now. Handles are matched as he writes his own: exactly, whatever the capitals. */
export async function askRole(me: Me, handle: string, role: GivenRole, reason: string): Promise<Answer> {
  const why = words(reason); if (me.role !== 'admin') return no('forbidden'); if (!why) return no('bad_reason');
  if (!(await getPool('operational').query(ADMIN, [me.accountId])).rowCount) return no('forbidden');
  const m = (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'member' AND deletion_requested_at IS NULL`, [handle.trim()])).rows[0];
  return m ? ask(me, 'give_role', m.id, role, null, why) : no('no_such');
}
/** F267 (N48): the job of supervising the professionals. Only for a checked professional, and only when nobody holds it. */
const CHECKED = `role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`;
export async function askSupervision(me: Me, handle: string, reason: string): Promise<Answer> {
  const why = words(reason); if (me.role !== 'admin') return no('forbidden'); if (!why) return no('bad_reason');
  const m = (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND ${CHECKED}`, [handle.trim()])).rows[0];
  return m ? ask(me, 'supervision', m.id, null, null, why) : no('no_such');
}
export async function askName(me: Me, mark: string, reason: string): Promise<Answer> {
  const why = words(reason); if (me.role !== 'admin') return no('forbidden'); if (!why) return no('bad_reason');
  const m = (await getPool('operational').query('SELECT id::text FROM operational.accounts WHERE role = ANY($1)', [Object.keys(LOG_ROLES)])).rows.filter((r) => markOf(r.id) === mark.trim().toLowerCase());
  return m.length === 1 ? ask(me, 'name_mark', m[0].id, null, mark.trim().toLowerCase(), why) : no('no_such'); // two people with one mark: no guess
}

type Row = { id: string; kind: 'give_role' | 'name_mark' | 'supervision'; subject_id: string; role: GivenRole | null; asked_by: string | null };
const request = async (q: Ask, id: string): Promise<Row | undefined> => (await q(`SELECT id, kind, subject_id, role, asked_by FROM operational.approvals WHERE id = $1 AND ${LIVE} FOR UPDATE`, [id])).rows[0];
const close = (q: Ask, id: string, by: string, outcome: string, note: string | null) => q('UPDATE operational.approvals SET outcome = $2, decided_by = $3, decided_at = now(), note = $4 WHERE id = $1', [id, outcome, by, note]);

export async function approve(me: Me, id: string): Promise<Answer> {
  const got = await asAdmin(me, async (q) => {
    const r = await request(q, id); if (!r) return no('gone');
    if (r.asked_by === me.accountId) return no('own_request');
    if (r.subject_id === me.accountId) return no('about_you');
    if (!r.asked_by || !(await q(ADMIN, [r.asked_by])).rowCount) return no('gone'); // the one who asked is no longer an admin
    if (r.kind === 'give_role') {
      if (!(await q(`UPDATE operational.accounts SET role = $2 WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [r.subject_id, r.role])).rowCount) return no('gone');
      await q('DELETE FROM operational.sessions WHERE account_id = $1', [r.subject_id]);
    }
    if (r.kind === 'supervision') {
      if ((await q('SELECT 1 FROM operational.supervisors', [])).rowCount) return no('taken');
      if (!(await q(`INSERT INTO operational.supervisors (account_id, derived_from) SELECT id, $2 FROM operational.accounts WHERE id = $1 AND ${CHECKED}`, [r.subject_id, `approval:${id}`])).rowCount) return no('gone');
      await q('DELETE FROM operational.sessions WHERE account_id = $1', [r.subject_id]);
    }
    await close(q, id, me.accountId, 'approved', null); return r;
  });
  if (!('id' in got)) return got;
  await auditEvent(me.accountId, 'approval.approved', { request: id, kind: got.kind, ...(got.role ? { role: got.role } : {}), accountId: got.subject_id });
  if (got.kind === 'give_role') void notify(got.subject_id, 'System', lines.roleGiven(), null, 'roleGiven').catch(() => {});
  if (got.kind === 'supervision') void notify(got.subject_id, 'System', lines.supervisionGiven(), null, 'supervisionGiven').catch(() => {});
  void notify(got.asked_by!, 'System', lines.approvalDone(), null, 'approvalDone').catch(() => {});
  return { ok: true };
}
export async function decline(me: Me, id: string, note: string): Promise<Answer> {
  const why = words(note); if (!why) return no('bad_reason');
  const got = await asAdmin(me, async (q) => { const r = await request(q, id); if (!r) return no('gone'); if (r.asked_by === me.accountId) return no('own_request'); await close(q, id, me.accountId, 'declined', why); return r; });
  if (!('id' in got)) return got;
  await auditEvent(me.accountId, 'approval.declined', { request: id, kind: got.kind, reason: why.slice(0, 200) });
  if (got.asked_by) void notify(got.asked_by, 'System', lines.approvalDone(), null, 'approvalDone').catch(() => {});
  return { ok: true };
}
export async function withdraw(me: Me, id: string): Promise<boolean> {
  const got = await asAdmin(me, async (q) => { const r = await request(q, id); if (!r || r.asked_by !== me.accountId) return no('gone'); await close(q, id, me.accountId, 'withdrawn', null); return r; });
  if (!('id' in got)) return false;
  await auditEvent(me.accountId, 'approval.withdrawn', { request: id, kind: got.kind }); return true;
}

export interface Waiting { id: string; kind: Row['kind']; about: string; role: GivenRole | null; reason: string; by: string | null; at: string; until: string; mine: boolean }
export interface Decided extends Omit<Waiting, 'until' | 'by' | 'mine'> { outcome: 'approved' | 'declined' | 'withdrawn'; asker: string | null; by: string | null; note: string | null; name: string | null }
const FROM = `FROM operational.approvals p JOIN operational.accounts s ON s.id = p.subject_id LEFT JOIN operational.accounts a ON a.id = p.asked_by LEFT JOIN operational.accounts d ON d.id = p.decided_by`;
/** `about` is a mark until two people have said yes: whose it is never reaches this list. */
export async function waiting(me: Me): Promise<Waiting[]> {
  if (me.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(`SELECT p.*, COALESCE(p.mark, s.handle) AS about, a.handle AS by, p.asked_at + interval '${OPEN_DAYS} days' AS until ${FROM} WHERE ${LIVE} ORDER BY p.asked_at`)).rows
    .map((r) => ({ id: r.id, kind: r.kind, about: r.about, role: r.role, reason: r.reason, by: r.by, at: r.asked_at.toISOString(), until: r.until.toISOString(), mine: r.asked_by === me.accountId }));
}
/** The last thirty decided. A name is read only by the admin who asked, for a day after the yes. */
export async function decided(me: Me): Promise<Decided[]> {
  if (me.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT p.*, COALESCE(p.mark, s.handle) AS about, a.handle AS asker, d.handle AS by,
            CASE WHEN p.kind = 'name_mark' AND p.outcome = 'approved' AND p.asked_by = $1 AND p.decided_at > now() - interval '${NAME_HOURS} hours' THEN s.handle END AS name
       ${FROM} WHERE p.outcome IS NOT NULL ORDER BY p.decided_at DESC LIMIT 30`, [me.accountId])).rows
    .map((r) => ({ id: r.id, kind: r.kind, about: r.about, role: r.role, reason: r.reason, at: r.decided_at.toISOString(), outcome: r.outcome, asker: r.asker, by: r.by, note: r.note, name: r.name }));
}
export async function approvalsWaiting(): Promise<number> { return (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.approvals WHERE ${LIVE}`)).rows[0].n; }
/** his data copy: a staff role asked for or given to him. A request for the name behind his mark is not in it (a question for the lawyer). */
export async function rolesAskedFor(me: string) { return (await getPool('operational').query(`SELECT COALESCE(role, kind) AS role, reason, asked_at, outcome, decided_at FROM operational.approvals WHERE subject_id = $1 AND kind <> 'name_mark' ORDER BY asked_at`, [me])).rows; }
