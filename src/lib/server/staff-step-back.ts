import type { PoolClient } from 'pg';
import cfg from '../../../config/grootman.v0.json';
import { eachInTurn } from './run-once';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { WAS, endStaffRole, tellLeft } from './role-removal';

/**
 * F190 (PR-45, N105, N106) — a professional, moderator or admin gives his staff role back himself. OPERATIONAL store. One tap, no reason asked,
 * then an undo window in which nothing changes. When it closes the role ends as it does when an admin ends it, and he can read what he did here.
 * The last admin can't go: somebody must be left who can give a role and stop an account.
 */
export const UNDO_HOURS = cfg.stepBackUndoHours; // the same stand-in as for a grootman
const ANOTHER = `EXISTS (SELECT 1 FROM operational.accounts o WHERE o.role = 'admin' AND o.id <> $1 AND o.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM operational.staff_step_backs s WHERE s.account_id = o.id AND s.done_at IS NULL))`;

export interface Leaving { was: string; on: string; done: boolean }
/** the last time he stepped back, or null */
export async function myStepBack(me: string): Promise<Leaving | null> {
  const r = (await getPool('operational').query('SELECT was, takes_effect_at, done_at FROM operational.staff_step_backs WHERE account_id = $1 ORDER BY asked_at DESC LIMIT 1', [me])).rows[0];
  return r ? { was: WAS[r.was], on: (r.done_at ?? r.takes_effect_at).toISOString(), done: !!r.done_at } : null;
}
/** inside the caller's transaction, under the 'staff-roles' lock */
export async function leave(c: PoolClient, me: string): Promise<'ok' | 'last_admin' | 'no'> {
  const a = (await c.query(`SELECT role, ${ANOTHER} AS another FROM operational.accounts WHERE id = $1 AND (role IN ('admin', 'moderator') OR (role = 'expert' AND expert_status = 'verified')) AND deletion_requested_at IS NULL`, [me])).rows[0];
  if (!a) return 'no';
  if (a.role === 'admin' && !a.another) return 'last_admin';
  return (await c.query(`INSERT INTO operational.staff_step_backs (account_id, was, takes_effect_at) VALUES ($1, $2, now() + make_interval(hours => $3)) ON CONFLICT DO NOTHING`, [me, a.role, UNDO_HOURS])).rowCount ? 'ok' : 'no';
}
/** the same: his window has closed. Null: it has not, or he is the only admin left */
export async function finish(c: PoolClient, id: string) {
  const a = (await c.query(`SELECT a.handle, a.role, ${ANOTHER} AS another FROM operational.accounts a JOIN operational.staff_step_backs s ON s.account_id = a.id AND s.was = a.role WHERE a.id = $1 AND s.done_at IS NULL AND s.takes_effect_at <= now()`, [id])).rows[0];
  if (!a || (a.role === 'admin' && !a.another)) return null;
  await c.query('UPDATE operational.staff_step_backs SET done_at = now() WHERE account_id = $1 AND done_at IS NULL', [id]);
  return { handle: a.handle as string, left: await endStaffRole(c, id) };
}
export async function stepBackAsStaff(me: string): Promise<'ok' | 'last_admin' | 'no'> {
  const c = await getPool('operational').connect(); let out: 'ok' | 'last_admin' | 'no', others: { id: string }[] = [];
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`); // of two last admins who go at the same moment, one stays
    out = await leave(c, me);
    if (out === 'ok') others = (await c.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [me])).rows;
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (out === 'ok') { await auditEvent(me, 'staff.step_back', {}); for (const o of others) void notify(o.id, 'System', lines.staffLeaving(), null, 'staffLeaving').catch(() => {}); }
  return out;
}
export async function stayAsStaff(me: string): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.staff_step_backs WHERE account_id = $1 AND done_at IS NULL AND takes_effect_at > now()', [me]);
  if (r.rowCount) await auditEvent(me, 'staff.step_back_undone', {});
  return !!r.rowCount;
}
/** Every few minutes (hooks.server.ts): the ones whose window has closed. Each once, however many servers run it. */
export async function finishStaffStepBacks(): Promise<number> {
  const due = (await getPool('operational').query('SELECT account_id FROM operational.staff_step_backs WHERE done_at IS NULL AND takes_effect_at <= now() LIMIT 100')).rows as { account_id: string }[];
  let done = 0;
  await eachInTurn(due, async ({ account_id: id }) => {
    const c = await getPool('operational').connect(); let gone;
    try {
      await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`);
      gone = await finish(c, id);
      await c.query('COMMIT');
    } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
    if (!gone) return; // the other admins went first: he stays until there is another, and his page says so
    done++; tellLeft(gone.left, gone.handle, id);
    await auditEvent('system', 'staff.stepped_back', { accountId: id });
    void notify(id, 'System', lines.staffThanks(), null, 'staffThanks').catch(() => {});
  });
  return done;
}
export interface Done { label: string; n: number }
/** N105, N106: what he did here, in whole numbers, for him alone. Never set beside anybody else's; nothing about one man. */
export async function whatIDid(me: string): Promise<Done[]> {
  const r = (await getPool('operational').query(
    `SELECT (SELECT count(*) FROM operational.bookings b WHERE b.expert_account_id = $1 AND b.status = 'confirmed' AND b.not_met_at IS NULL AND b.starts_at < now())::int AS sessions,
            (SELECT count(DISTINCT member_account_id) FROM operational.bookings b WHERE b.expert_account_id = $1 AND b.status = 'confirmed' AND b.not_met_at IS NULL AND b.starts_at < now())::int AS men,
            (SELECT count(*) FROM operational.reports r WHERE r.decided_by = $1)::int AS reports,
            (SELECT count(*) FROM operational.staff_shifts s WHERE s.account_id = $1 AND s.ended_at IS NOT NULL)::int AS shifts`, [me])).rows[0];
  return ([['Sessions you held', r.sessions], ['Men you held them with', r.men], ['Reports you decided', r.reports], ['Shifts you worked', r.shifts]] as [string, number][]).filter(([, n]) => n > 0).map(([label, n]) => ({ label, n }));
}
/** N105 (F349): what a letter of thanks may say. Only somebody whose role has ended; since when, only where a person's yes is on record. */
export async function letterFacts(me: string): Promise<{ was: string; from: string | null; until: string; sessions: number } | null> {
  const left = await myStepBack(me); if (!left?.done) return null;
  const r = (await getPool('operational').query(`SELECT a.role, (SELECT min(decided_at) FROM operational.verification_decisions d WHERE d.account_id = a.id AND d.decision = 'verified') AS since FROM operational.accounts a WHERE a.id = $1`, [me])).rows[0];
  if (r?.role !== 'member') return null;
  return { was: left.was, from: left.was === WAS.expert ? r.since?.toISOString() ?? null : null, until: left.on, sessions: left.was === WAS.expert ? (await whatIDid(me)).find((d) => d.label === 'Sessions you held')?.n ?? 0 : 0 };
}
/** his data copy */
export async function staffStepBacks(me: string) { return (await getPool('operational').query('SELECT was, asked_at, takes_effect_at, done_at FROM operational.staff_step_backs WHERE account_id = $1 ORDER BY asked_at', [me])).rows; }
/** for the admins' list: who is on the way out, and when */
export async function staffLeavingSoon(): Promise<Map<string, string>> { return new Map((await getPool('operational').query('SELECT account_id::text AS id, takes_effect_at FROM operational.staff_step_backs WHERE done_at IS NULL')).rows.map((r) => [r.id, r.takes_effect_at.toISOString()])); }
