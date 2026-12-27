import { createHmac, randomBytes } from 'node:crypto';
import { env } from './env';
import { getPool } from './db';
import { auditEvent } from './audit';
import { bannedNow } from './bans';
import { REASON_MOST, tellAdmins } from './approvals';
import { lines, notify } from './notifications';
import { BY_LINK } from './staff-training';

/**
 * MD-26 (F219) — moderators join only by a link from an admin, after they were screened outside the app. The link carries no role:
 * pressing it asks for one in the name of the admin who made it, and a different admin decides on /admin/approvals (F188). So a
 * link that reached the wrong person opens nothing. OPERATIONAL store; the link itself is shown once and kept only as a keyed hash.
 */
export const LINK_DAYS = 7, MOST_OPEN = 20; // stand-ins, for the operator
type Me = { accountId: string; role: string };
const hashOf = (code: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-staff-invite:' + code).digest('hex');
const ADMIN = `SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`;

export async function makeInvite(me: Me, words: string): Promise<{ ok: true; code: string } | { ok: false; reason: 'forbidden' | 'bad_reason' | 'too_many' }> {
  const reason = words.trim(), op = getPool('operational');
  if (me.role !== 'admin' || !(await op.query(ADMIN, [me.accountId])).rowCount) return { ok: false, reason: 'forbidden' };
  if (!reason || reason.length > REASON_MOST) return { ok: false, reason: 'bad_reason' };
  if ((await op.query('SELECT count(*)::int AS n FROM operational.staff_invites WHERE outcome IS NULL AND runs_out_at > now()')).rows[0].n >= MOST_OPEN) return { ok: false, reason: 'too_many' };
  const code = randomBytes(24).toString('base64url');
  const { id } = (await op.query('INSERT INTO operational.staff_invites (code_hash, reason, made_by, runs_out_at) VALUES ($1, $2, $3, now() + make_interval(days => $4)) RETURNING id', [hashOf(code), reason, me.accountId, LINK_DAYS])).rows[0];
  await auditEvent(me.accountId, 'invite.made', { invite: id }); // never the link
  return { ok: true, code };
}

export type LinkState = 'open' | 'used' | 'over' | 'unknown';
/** what the person who opened it sees; never who made it, or why */
export async function readInvite(code: string): Promise<LinkState> {
  const i = (await getPool('operational').query('SELECT outcome, runs_out_at > now() AS live FROM operational.staff_invites WHERE code_hash = $1', [hashOf(code)])).rows[0];
  return !i ? 'unknown' : i.outcome === 'used' ? 'used' : i.outcome || !i.live ? 'over' : 'open';
}

export type JoinNo = 'used' | 'over' | 'unknown' | 'staff' | 'banned' | 'asked';
export async function acceptInvite(me: Me, code: string): Promise<{ ok: true } | { ok: false; reason: JoinNo }> {
  if (await bannedNow(me.accountId)) return { ok: false, reason: 'banned' };
  const c = await getPool('operational').connect(), out = async (reason: JoinNo) => { await c.query('ROLLBACK'); return { ok: false as const, reason }; };
  let i: { id: string; made_by: string }, request: string;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`); // one change to roles at a time (approvals.ts)
    const r = (await c.query('SELECT id, made_by, reason, outcome, request_id, runs_out_at > now() AS live FROM operational.staff_invites WHERE code_hash = $1 FOR UPDATE', [hashOf(code)])).rows[0];
    if (!r) return await out('unknown');
    // his own second press, or an answer that got lost: the same yes
    if (r.outcome === 'used') { if ((await c.query('SELECT 1 FROM operational.approvals WHERE id = $1 AND subject_id = $2', [r.request_id, me.accountId])).rowCount) { await c.query('ROLLBACK'); return { ok: true }; } return await out('used'); }
    if (r.outcome || !r.live || !r.made_by || !(await c.query(ADMIN, [r.made_by])).rowCount) return await out('over'); // also when the one who made it is no admin any more
    if (!(await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount) return await out('staff');
    if ((await c.query(`SELECT 1 FROM operational.approvals WHERE subject_id = $1 AND kind = 'give_role' AND outcome IS NULL AND asked_at > now() - interval '7 days'`, [me.accountId])).rowCount) return await out('asked');
    request = (await c.query(`INSERT INTO operational.approvals (kind, subject_id, role, reason, asked_by, derived_from) VALUES ('give_role', $1, 'moderator', $2, $3, 'staff_invite') RETURNING id`, [me.accountId, r.reason, r.made_by])).rows[0].id;
    await c.query(`UPDATE operational.staff_invites SET outcome = 'used', ended_at = now(), request_id = $2 WHERE id = $1`, [r.id, request]);
    await c.query('COMMIT'); i = r;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'invite.accepted', { invite: i.id, request });
  await tellAdmins(i.made_by); // the one who made it can't decide it
  return { ok: true };
}

/** "This isn't me": anybody who holds the link can close it, signed in or not. It opens nothing, so this can only make things safer. */
export async function wrongPerson(code: string): Promise<boolean> {
  const i = (await getPool('operational').query(`UPDATE operational.staff_invites SET outcome = 'wrong_person', ended_at = now() WHERE code_hash = $1 AND outcome IS NULL RETURNING id, made_by`, [hashOf(code)])).rows[0];
  if (!i) return false;
  await auditEvent('system', 'invite.wrong_person', { invite: i.id });
  for (const a of (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL`)).rows) void notify(a.id, 'System', lines.inviteWrong(), null, 'inviteWrong');
  return true;
}
export async function takeBackInvite(me: Me, id: string): Promise<boolean> {
  if (me.role !== 'admin') return false;
  const ok = !!(await getPool('operational').query(`UPDATE operational.staff_invites SET outcome = 'taken_back', ended_at = now() WHERE id = $1 AND outcome IS NULL AND runs_out_at > now()`, [id])).rowCount;
  if (ok) await auditEvent(me.accountId, 'invite.taken_back', { invite: id });
  return ok;
}

export interface Invite { id: string; reason: string; by: string | null; at: string; until: string; state: 'open' | 'used' | 'wrong_person' | 'taken_back' | 'over'; who: string | null; role: 'waiting' | 'yes' | 'no' | null; /** N61: how far his training is, once he has the role */ training: { id: string; done: number; signedAt: string | null; courseAt: string | null } | null }
export async function invites(me: Me): Promise<Invite[]> {
  if (me.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT i.*, a.handle AS by, s.handle AS who, p.outcome AS decided, i.runs_out_at > now() AS live, p.asked_at > now() - interval '7 days' AS waits, s.role AS now_role, s.id AS account, COALESCE(cardinality(t.done), 0) AS parts, t.signed_at, t.course_at FROM operational.staff_invites i LEFT JOIN operational.accounts a ON a.id = i.made_by
       LEFT JOIN operational.approvals p ON p.id = i.request_id LEFT JOIN operational.accounts s ON s.id = p.subject_id LEFT JOIN operational.staff_training t ON t.account_id = s.id ORDER BY i.captured_at DESC LIMIT 50`)).rows
    .map((r) => ({ id: r.id, reason: r.reason, by: r.by, at: r.captured_at.toISOString(), until: r.runs_out_at.toISOString(), state: r.outcome ?? (r.live ? 'open' : 'over'), who: r.who, role: !r.who ? null : r.decided === 'approved' ? 'yes' : r.decided || !r.waits ? 'no' : 'waiting', training: r.decided === 'approved' && r.now_role === 'moderator' ? { id: r.account, done: r.parts, signedAt: r.signed_at?.toISOString() ?? null, courseAt: r.course_at?.toISOString() ?? null } : null }));
}
/** L973: an admin saw that a moderator who came by a link did the course outside the app. True when it is written down, now or before. */
export async function courseDone(me: Me, who: string): Promise<boolean> {
  if (me.role !== 'admin' || me.accountId === who) return false;
  const op = getPool('operational');
  const r = await op.query(
    `INSERT INTO operational.staff_training AS t (account_id, course_at, course_by) SELECT a.id, now(), $1 FROM operational.accounts a WHERE a.id = $2 AND ${BY_LINK} AND EXISTS (${ADMIN})
       ON CONFLICT (account_id) DO UPDATE SET course_at = now(), course_by = EXCLUDED.course_by WHERE t.course_at IS NULL`, [me.accountId, who]);
  if (r.rowCount) { await auditEvent(me.accountId, 'staff.course_recorded', { accountId: who }); return true; }
  return !!(await op.query('SELECT 1 FROM operational.staff_training WHERE account_id = $1 AND course_at IS NOT NULL', [who])).rowCount;
}
