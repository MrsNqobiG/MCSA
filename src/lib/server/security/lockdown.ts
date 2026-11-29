import { getPool } from '../db';
import { auditEvent } from '../audit';
import { log } from '../log';

/**
 * S5 — automatic response by FIXED RULES (Amendment 01 §4b, approved 10 Nov; Data Self-Defence D6). Not AI: the
 * watchers (S1, S2) only flag; these rules act.
 *  - The rule: past the overall ceiling of help-request reads in the window (all staff together), the app locks down.
 *    The ceiling is the monitor's existing one (config/monitor.v0.json decrypt_volume.hardCeiling), OPEN for the
 *    auditor. An admin can also lock down at once, with a reason.
 *  - A lockdown stops ONE thing: the release of help-request words to staff (decrypt-guard.ts asks here first).
 *    The man's help path never asks: the help card, "I'm not safe", claiming and first contact keep working.
 *  - Two different admins, each with a typed reason, end it. Never an automatic end, never an automatic deletion.
 * What it is not yet: a separate key service (DSD D2); here the app itself refuses to decrypt.
 */
let adminCountForTests: number | null = null;
let lastTooFewAlert = 0;
/** Tests only: how many admins the rule believes can vote (null = read the accounts); resets the alert's ten-minute quiet. */
export function _setAdminCountForTests(n: number | null): void { adminCountForTests = n; lastTooFewAlert = 0; }

/** L368: admins who could vote to end a lockdown: two-factor enrolled (the admin pages need it), not on the way to deletion. */
export async function adminsAbleToVote(): Promise<number> {
  return (await getPool('operational').query(
    `SELECT count(*)::int n FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL AND mfa_enrolled_at IS NOT NULL`)).rows[0].n as number;
}

/**
 * L370 (operator: "demo everything"): what the security console shows about the automatic rule's readiness. How many
 * admins could vote to end a lockdown, and when the rule last did NOT start one because fewer than two could (L368).
 * Counts and a time only.
 */
export async function lockdownReadiness(): Promise<{ admins: number; notStartedAt: string | null }> {
  const admins = adminCountForTests ?? (await adminsAbleToVote());
  const r = (await getPool('audit').query(
    `SELECT max(at) AS at FROM audit.log WHERE event_type = 'lockdown.not_started' AND at > now() - interval '24 hours'`)).rows[0];
  return { admins, notStartedAt: r?.at ? (r.at as Date).toISOString() : null };
}

export type Lockdown = { id: string; startedAt: string; trigger: 'decrypt_volume' | 'admin'; byAdmin: boolean; readsInWindow: number | null; votes: number };
type Staff = { accountId: string; role: string };

export async function activeLockdown(): Promise<Lockdown | null> {
  const r = (await getPool('operational').query(
    `SELECT l.id, l.started_at, l.trigger, l.started_by IS NOT NULL AS by_admin, l.reads_in_window,
            (SELECT count(*)::int FROM operational.lockdown_unlocks u WHERE u.lockdown_id = l.id) AS votes
       FROM operational.lockdowns l WHERE l.ended_at IS NULL`)).rows[0];
  return r ? { id: r.id, startedAt: (r.started_at as Date).toISOString(), trigger: r.trigger, byAdmin: r.by_admin, readsInWindow: r.reads_in_window, votes: r.votes } : null;
}

/** The fixed rule, called by the decryption guard with the overall count it has just read. Returns true when locked down. */
export async function lockdownByRule(readsInWindow: number, ceiling: number): Promise<boolean> {
  if (readsInWindow < ceiling) return false;
  // L368 (security review F2; operator 11 Nov, "recommend and assume my agreement"): a lockdown ends only when two
  // different admins agree. With fewer than two admins able to vote, an automatic lockdown could never end and would
  // cut every expert off from his claimed tickets' words for good. So the fixed rule does not start one: it raises an
  // alert (logged, at most once in ten minutes) for a person to act on. An admin can still lock down by hand.
  const admins = adminCountForTests ?? (await adminsAbleToVote());
  if (admins < 2) {
    if (Date.now() - lastTooFewAlert > 600_000) {
      lastTooFewAlert = Date.now();
      await auditEvent('system:lockdown', 'lockdown.not_started', { why: 'fewer_than_two_admins', admins, reads: readsInWindow, ceiling });
      log.error('lockdown_not_started', { name: 'decrypt_volume', count: 1 });
    }
    return false;
  }
  const ins = await getPool('operational').query(
    `INSERT INTO operational.lockdowns (trigger, reason, reads_in_window) VALUES ('decrypt_volume', 'The overall read ceiling was passed (fixed rule).', $1)
     ON CONFLICT DO NOTHING RETURNING id`, [readsInWindow]);
  if (ins.rowCount) {
    await auditEvent('system:lockdown', 'lockdown.started', { lockdownId: ins.rows[0].id, trigger: 'decrypt_volume', reads: readsInWindow, ceiling });
    log.error('lockdown_started', { name: 'decrypt_volume', count: 1 });
  }
  return true;
}

/** An admin locks down now, with a reason. Returns the lockdown id (the one already active, if there is one). */
export async function startLockdown(admin: Staff, reason: string): Promise<string> {
  if (admin.role !== 'admin') throw new Error('Only an admin can lock down.');
  const why = reason.trim();
  if (!why) throw new Error('A reason is required to lock down (logged).');
  const ins = await getPool('operational').query(
    `INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', $1, $2) ON CONFLICT DO NOTHING RETURNING id`, [admin.accountId, why.slice(0, 300)]);
  if (ins.rowCount) {
    await auditEvent(admin.accountId, 'lockdown.started', { lockdownId: ins.rows[0].id, trigger: 'admin', reason: why.slice(0, 200), role: admin.role });
    log.error('lockdown_started', { name: 'admin', count: 1 });
    return ins.rows[0].id;
  }
  return (await activeLockdown())!.id;
}

/** One admin's vote to unlock; the second different admin's vote ends the lockdown. */
export async function unlockVote(admin: Staff, lockdownId: string, reason: string): Promise<{ ok: true; ended: boolean; votes: number } | { ok: false; reason: 'forbidden' | 'reason_required' | 'not_found' | 'already_voted' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = reason.trim();
  if (!why) return { ok: false, reason: 'reason_required' };
  if (!/^[0-9a-f-]{36}$/i.test(lockdownId)) return { ok: false, reason: 'not_found' };
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    const l = (await client.query(`SELECT id FROM operational.lockdowns WHERE id = $1 AND ended_at IS NULL FOR UPDATE`, [lockdownId])).rows[0];
    if (!l) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    const v = await client.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [lockdownId, admin.accountId, why.slice(0, 300)]);
    if (!v.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'already_voted' }; }
    const votes = (await client.query(`SELECT count(*)::int n FROM operational.lockdown_unlocks WHERE lockdown_id = $1`, [lockdownId])).rows[0].n as number;
    const ended = votes >= 2;
    if (ended) await client.query(`UPDATE operational.lockdowns SET ended_at = now() WHERE id = $1`, [lockdownId]);
    await client.query('COMMIT');
    await auditEvent(admin.accountId, ended ? 'lockdown.ended' : 'lockdown.unlock_vote', { lockdownId, votes, reason: why.slice(0, 200), role: admin.role });
    return { ok: true, ended, votes };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
