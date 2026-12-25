import { createHmac, randomInt } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { env } from './env';

/**
 * F65 — sponsor codes (ST-20; operator 19 Oct "1+2+3", Δ186). An admin adds a sponsor and issues codes; a man enters one and
 * that sponsor's sessions open for him. The sponsor never learns who joined: nothing here is read by a sponsor, the desk gets
 * a total only from MIN_GROUP men up, in tens, and the audit log names neither the man nor the sponsor when he joins or leaves
 * (with one sponsor, or a count that moves by one, a named join would say whose it was). A code is kept as a keyed hash.
 * `sessions_left` is the sponsor's pool as the admin last set it; booking does not draw on it yet (professionals' stage).
 * OPERATIONAL store. ⟦OPEN-OPERATOR⟧ sessions per man per year (per contract); men already in when a code expires stay in.
 * ⟦COPY-UNREVIEWED⟧
 */
const MIN_GROUP = 10; // operator 19 Oct: cells under 10 hidden
export const MAX_CODE_DAYS = 730;
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // none that read alike (no I, L, O, U, 0, 1)
const plain = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** keyed with the server's secret: a copy of the table alone cannot be searched for codes */
const hashOf = (typed: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-sponsor-code:' + plain(typed)).digest('hex');

export type Mine = { sponsor: string; perYear: number; usedThisYear: number; poolEmpty: boolean; joinedAt: string };
/** His sponsor, if he has one. Sessions this year are his confirmed bookings since 1 January (Johannesburg). */
export async function mySponsor(me: string): Promise<Mine | null> {
  const r = (await getPool('operational').query(
    `SELECT s.name, s.sessions_per_year, s.sessions_left, m.captured_at,
            (SELECT count(*)::int FROM operational.bookings b WHERE b.member_account_id = m.account_id AND b.status = 'confirmed'
               AND b.created_at >= date_trunc('year', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg') AS used
       FROM operational.sponsor_members m JOIN operational.sponsors s ON s.id = m.sponsor_id WHERE m.account_id = $1`, [me])).rows[0];
  return r ? { sponsor: r.name as string, perYear: r.sessions_per_year as number, usedThisYear: r.used as number, poolEmpty: r.sessions_left === 0, joinedAt: (r.captured_at as Date).toISOString() } : null;
}

/** One sponsor at a time. A code that was never issued and one taken back answer the same. */
export async function enterCode(me: string, typed: string): Promise<{ ok: true; mine: Mine } | { ok: false; reason: 'not_valid' | 'expired' | 'already' }> {
  const pool = getPool('operational');
  const code = (await pool.query('SELECT id, sponsor_id, expires_at > now() AS live, revoked_at FROM operational.sponsor_codes WHERE code_hash = $1', [hashOf(typed)])).rows[0];
  if (!code || code.revoked_at) return { ok: false, reason: 'not_valid' };
  if (!code.live) return { ok: false, reason: 'expired' };
  // saved only while the code is still good, in the one statement
  const { rowCount } = await pool.query(
    `INSERT INTO operational.sponsor_members (account_id, sponsor_id, code_id)
       SELECT $1, c.sponsor_id, c.id FROM operational.sponsor_codes c WHERE c.id = $2 AND c.revoked_at IS NULL AND c.expires_at > now()
     ON CONFLICT (account_id) DO NOTHING`, [me, code.id]);
  const mine = await mySponsor(me);
  if (!mine) return { ok: false, reason: 'not_valid' };
  if (!rowCount) {
    // the same code again (a lost answer, a second tap): it is on, so say so
    const same = (await pool.query('SELECT 1 FROM operational.sponsor_members WHERE account_id = $1 AND code_id = $2', [me, code.id])).rowCount;
    return same ? { ok: true, mine } : { ok: false, reason: 'already' };
  }
  await auditEvent('system', 'sponsor.joined', {}); // neither who nor which sponsor
  return { ok: true, mine };
}

export async function removeCode(me: string): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.sponsor_members WHERE account_id = $1', [me]);
  if (r.rowCount) await auditEvent('system', 'sponsor.left', {});
  return !!r.rowCount;
}

/** AD: the desk. `men` is null under MIN_GROUP and after that rounded down to the ten, so that men cannot be counted one by one. Never who. */
export async function sponsorDesk() {
  const pool = getPool('operational');
  const sponsors = (await pool.query(
    `SELECT s.id, s.name, s.sessions_per_year, s.sessions_left, (SELECT count(*)::int FROM operational.sponsor_members m WHERE m.sponsor_id = s.id) AS men
       FROM operational.sponsors s ORDER BY lower(s.name)`)).rows;
  const codes = (await pool.query('SELECT id, sponsor_id, expires_at, expires_at > now() AS live, revoked_at FROM operational.sponsor_codes ORDER BY captured_at')).rows;
  return {
    minGroup: MIN_GROUP, maxDays: MAX_CODE_DAYS,
    sponsors: sponsors.map((s) => ({
      id: s.id as string, name: s.name as string, perYear: s.sessions_per_year as number, sessionsLeft: s.sessions_left as number,
      men: (s.men as number) < MIN_GROUP ? null : Math.floor((s.men as number) / MIN_GROUP) * MIN_GROUP,
      codes: codes.filter((c) => c.sponsor_id === s.id).map((c) => ({ id: c.id as string, expiresAt: (c.expires_at as Date).toISOString(), state: c.revoked_at ? 'taken back' as const : c.live ? 'live' as const : 'expired' as const }))
    }))
  };
}

export async function addSponsor(admin: string, name: string, perYear: number, sessions: number): Promise<{ ok: true; id: string } | { ok: false; reason: 'already' }> {
  const r = await getPool('operational').query(
    'INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left, created_by) VALUES ($1, $2, $3, $4) ON CONFLICT (lower(name)) DO NOTHING RETURNING id', [name, perYear, sessions, admin]);
  if (!r.rowCount) return { ok: false, reason: 'already' };
  await auditEvent(admin, 'sponsor.added', { sponsorId: r.rows[0].id });
  return { ok: true, id: r.rows[0].id as string };
}

/** The pool as the admin counts it now. */
export async function setPool(admin: string, sponsorId: string, sessions: number): Promise<boolean> {
  const r = await getPool('operational').query('UPDATE operational.sponsors SET sessions_left = $2 WHERE id = $1', [sponsorId, sessions]);
  if (r.rowCount) await auditEvent(admin, 'sponsor.pool_set', { sponsorId, sessions });
  return !!r.rowCount;
}

/** A new code, shown to the admin this once (XXXX-XXXX-XXXX); only its hash is kept. */
export async function issueCode(admin: string, sponsorId: string, days: number): Promise<{ ok: true; code: string } | { ok: false; reason: 'not_found' }> {
  const raw = Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
  const r = await getPool('operational').query(
    `INSERT INTO operational.sponsor_codes (sponsor_id, code_hash, expires_at, created_by)
       SELECT s.id, $2, now() + make_interval(days => $3), $4 FROM operational.sponsors s WHERE s.id = $1 RETURNING id`, [sponsorId, hashOf(raw), days, admin]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await auditEvent(admin, 'sponsor.code_issued', { sponsorId, codeId: r.rows[0].id, days });
  return { ok: true, code: raw.replace(/(.{4})(?=.)/g, '$1-') };
}

/** Stops new men joining with it. Men already in stay in. */
export async function takeBackCode(admin: string, codeId: string): Promise<boolean> {
  const r = await getPool('operational').query('UPDATE operational.sponsor_codes SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [codeId]);
  if (r.rowCount) await auditEvent(admin, 'sponsor.code_taken_back', { codeId });
  return !!r.rowCount;
}

/** s23: his sponsor and when he joined. */
export async function sponsorExport(me: string) {
  const m = await mySponsor(me);
  return m ? { sponsor: m.sponsor, joinedAt: m.joinedAt } : null;
}
