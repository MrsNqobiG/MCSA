import { createHmac, randomInt } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { env } from './env';
import { leftWords, poolNow } from './session-pools';

/**
 * F65 — sponsor codes (ST-20; operator 19 Oct "1+2+3", Δ186). An admin adds a sponsor and issues codes; a man enters one and
 * is saved with that sponsor. The sponsor never learns who joined: nothing here is read by a sponsor, the desk gets
 * a total only from MIN_GROUP men up, in tens, and the audit log names neither the man nor the sponsor when he joins or leaves
 * (with one sponsor, or a count that moves by one, a named join would say whose it was). A code is kept as a keyed hash.
 * `sessions_left` is the sponsor's pool as the admin last set it, on `pool_set_at`. F384: a booking takes a session from it
 * (session-pools.ts), and the desk sees what is left in tens only.
 * One code per man would let an employer's list and this table together name him (`code_id`): the desk asks for one per group.
 * Codes are keyed with SESSION_SECRET, so changing that secret ends every code that has not been used yet.
 * OPERATIONAL store. ⟦OPEN-OPERATOR⟧ sessions per man per year (per contract); men already in when a code expires stay in.
 * ⟦COPY-UNREVIEWED⟧
 */
const MIN_GROUP = 10; // operator 19 Oct: cells under 10 hidden
export const MAX_CODE_DAYS = 730;
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // none that read alike (no I, L, O, U, 0, 1)
const plain = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** keyed with the server's secret: a copy of the table alone cannot be searched for codes */
const hashOf = (typed: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-sponsor-code:' + plain(typed)).digest('hex');

/** F377 (SP-02): a contract runs from its first day to its last, both in it, by the day in South Africa. No dates: a draft. */
const TODAY = `(now() AT TIME ZONE 'Africa/Johannesburg')::date`, STATE = `CASE WHEN s.starts_on IS NULL THEN 'draft' WHEN s.ends_on < ${TODAY} THEN 'ended' WHEN s.starts_on > ${TODAY} THEN 'coming' ELSE 'active' END`;
type Contract = 'draft' | 'coming' | 'active' | 'ended';

/** `over`: the last day, once the contract has ended. He stays in, and is told that the sessions are over. */
export type Mine = { sponsor: string; perYear: number; joinedAt: string; over: string | null; /** F399: 2 = he read that huddles are counted too */ told: 1 | 2 };
/** His sponsor, if he has one, and what it offers. Never what is used or left (above). */
export async function mySponsor(me: string): Promise<Mine | null> {
  const r = (await getPool('operational').query(
    `SELECT s.name, s.sessions_per_year, m.captured_at, m.told, CASE WHEN ${STATE} = 'ended' THEN s.ends_on::text END AS over
       FROM operational.sponsor_members m JOIN operational.sponsors s ON s.id = m.sponsor_id WHERE m.account_id = $1`, [me])).rows[0];
  return r ? { sponsor: r.name as string, perYear: r.sessions_per_year as number, joinedAt: (r.captured_at as Date).toISOString(), over: r.over as string | null, told: r.told as 1 | 2 } : null;
}

/** One sponsor at a time. A code that was never issued and one taken back answer the same. */
export async function enterCode(me: string, typed: string, told: 1 | 2 = 1): Promise<{ ok: true; mine: Mine } | { ok: false; reason: 'not_valid' | 'expired' | 'not_yet' | 'already' }> {
  const pool = getPool('operational');
  const code = (await pool.query(`SELECT c.id, c.expires_at > now() AS live, c.revoked_at, ${STATE} AS contract FROM operational.sponsor_codes c JOIN operational.sponsors s ON s.id = c.sponsor_id WHERE c.code_hash = $1`, [hashOf(typed)])).rows[0];
  if (!code || code.revoked_at) return { ok: false, reason: 'not_valid' };
  // the same code again (a lost answer, a second tap) is on, whatever its dates are now
  const again = async () => !!(await pool.query('SELECT 1 FROM operational.sponsor_members WHERE account_id = $1 AND code_id = $2', [me, code.id])).rowCount;
  if (!code.live || code.contract !== 'active') { if (await again()) return { ok: true, mine: (await mySponsor(me))! }; return { ok: false, reason: code.live && (code.contract === 'coming' || code.contract === 'draft') ? 'not_yet' : 'expired' }; }
  // saved only while the code is still good, in the one statement
  const { rowCount } = await pool.query(
    `INSERT INTO operational.sponsor_members (account_id, sponsor_id, code_id, told)
       SELECT $1, c.sponsor_id, c.id, $3 FROM operational.sponsor_codes c JOIN operational.sponsors s ON s.id = c.sponsor_id WHERE c.id = $2 AND c.revoked_at IS NULL AND c.expires_at > now() AND ${STATE} = 'active'
     ON CONFLICT (account_id) DO NOTHING`, [me, code.id, told]);
  const mine = await mySponsor(me);
  if (!mine) return { ok: false, reason: 'not_valid' };
  if (!rowCount) {
    return (await again()) ? { ok: true, mine } : { ok: false, reason: 'already' };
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
    `SELECT s.id, s.name, s.sessions_per_year, s.sessions_left, s.pool_set_at, s.starts_on::text AS starts_on, s.ends_on::text AS ends_on, ${STATE} AS contract, (SELECT count(*)::int FROM operational.sponsor_members m WHERE m.sponsor_id = s.id) AS men
       FROM operational.sponsors s ORDER BY lower(s.name)`)).rows;
  const codes = (await pool.query('SELECT id, sponsor_id, expires_at, expires_at > now() AS live, revoked_at FROM operational.sponsor_codes ORDER BY captured_at')).rows;
  const left = await Promise.all(sponsors.map((s) => poolNow(pool, s.id)));
  return {
    minGroup: MIN_GROUP, maxDays: MAX_CODE_DAYS,
    sponsors: sponsors.map((s, i) => ({
      id: s.id as string, name: s.name as string, perYear: s.sessions_per_year as number, sessionsSet: s.sessions_left as number, setOn: s.pool_set_at as Date, ...leftWords(left[i]!), startsOn: s.starts_on as string | null, endsOn: s.ends_on as string | null, contract: s.contract as Contract,
      men: (s.men as number) < MIN_GROUP ? null : Math.floor((s.men as number) / MIN_GROUP) * MIN_GROUP,
      codes: codes.filter((c) => c.sponsor_id === s.id).map((c) => ({ id: c.id as string, expiresAt: (c.expires_at as Date).toISOString(), state: c.revoked_at ? 'taken back' as const : c.live ? 'live' as const : 'expired' as const }))
    }))
  };
}

export async function addSponsor(admin: string, name: string, perYear: number, sessions: number, from: string, to: string): Promise<{ ok: true; id: string } | { ok: false; reason: 'already' }> {
  const r = await getPool('operational').query(
    'INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left, created_by, starts_on, ends_on) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (lower(name)) DO NOTHING RETURNING id', [name, perYear, sessions, admin, from, to]);
  if (!r.rowCount) return { ok: false, reason: 'already' };
  await auditEvent(admin, 'sponsor.added', { sponsorId: r.rows[0].id });
  return { ok: true, id: r.rows[0].id as string };
}

/** The pool as the admin counts it now. */
export async function setPool(admin: string, sponsorId: string, sessions: number): Promise<boolean> {
  const r = await getPool('operational').query('UPDATE operational.sponsors SET sessions_left = $2, pool_set_at = now() WHERE id = $1', [sponsorId, sessions]);
  if (r.rowCount) await auditEvent(admin, 'sponsor.pool_set', { sponsorId, sessions });
  return !!r.rowCount;
}

/** The contract's dates. A last day in the past ends it now: no new man can join, and men already in are told that the sessions are over. */
export async function setDates(admin: string, sponsorId: string, from: string, to: string): Promise<boolean> {
  const r = await getPool('operational').query('UPDATE operational.sponsors SET starts_on = $2, ends_on = $3 WHERE id = $1', [sponsorId, from, to]);
  if (r.rowCount) await auditEvent(admin, 'sponsor.dates_set', { sponsorId, from, to });
  return !!r.rowCount;
}

/** A new code, shown to the admin this once (XXXX-XXXX-XXXX); only its hash is kept. It never outlives the contract, and there is none for a draft or one that ended. */
export async function issueCode(admin: string, sponsorId: string, days: number): Promise<{ ok: true; code: string } | { ok: false; reason: 'not_found' | 'no_contract' }> {
  const raw = Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
  const r = await getPool('operational').query(
    `INSERT INTO operational.sponsor_codes (sponsor_id, code_hash, expires_at, created_by)
       SELECT s.id, $2, least(now() + make_interval(days => $3), (s.ends_on + 1)::timestamp AT TIME ZONE 'Africa/Johannesburg' - interval '1 second'), $4 FROM operational.sponsors s WHERE s.id = $1 AND ${STATE} IN ('coming', 'active') RETURNING id`, [sponsorId, hashOf(raw), days, admin]);
  if (!r.rowCount) return { ok: false, reason: (await getPool('operational').query('SELECT 1 FROM operational.sponsors WHERE id = $1', [sponsorId])).rowCount ? 'no_contract' : 'not_found' };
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
  return m ? { sponsor: m.sponsor, joinedAt: m.joinedAt, countedInHuddleTotals: m.told === 2 } : null;
}
