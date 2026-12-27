import { createHash, randomInt } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * ON-31 (L1114): one-use invite codes. MCSA is a test version and needs none, so nothing here ever stops a man from joining, and
 * help never asks for one. No letter or number that is easily mistaken for another: no 0, O, 1, I or L.
 */
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const INVITE_COOKIE = 'mcsa_invite';
/** what he typed, whatever the case, spaces or dashes; null when it can't be a code */
export function plainCode(typed: string): string | null {
  const c = typed.toUpperCase().replace(/[\s\-–—]/g, '');
  return c.length === 10 && [...c].every((x) => LETTERS.includes(x)) ? c : null;
}
const hash = (code: string) => createHash('sha256').update(`mcsa-invite:${code}`).digest('hex');

export async function lookAtInvite(code: string): Promise<'good' | 'used' | 'unknown'> {
  const r = await getPool('operational').query('SELECT used FROM operational.invites WHERE code_hash = $1', [hash(code)]);
  return !r.rows[0] ? 'unknown' : r.rows[0].used ? 'used' : 'good';
}

/** true once for each code, however many ask at the same moment */
export async function useInvite(code: string): Promise<boolean> {
  return (await getPool('operational').query('UPDATE operational.invites SET used = true WHERE code_hash = $1 AND NOT used', [hash(code)])).rowCount === 1;
}

/** the codes leave the server here only: they can't be shown again. The page's own reference makes a second send of it count once. */
export async function makeInvites(admin: string, batch: string, label: string, count: number): Promise<string[] | null> {
  const codes = new Set<string>();
  while (codes.size < count) codes.add(Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join(''));
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [batch]);
    if ((await c.query('SELECT 1 FROM operational.invites WHERE batch = $1 LIMIT 1', [batch])).rowCount) { await c.query('ROLLBACK'); return null; }
    await c.query('INSERT INTO operational.invites (batch, label, code_hash, made_by) SELECT $1, $2, h, $3 FROM unnest($4::text[]) h', [batch, label, admin, [...codes].map(hash)]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin, 'invites.made', { batch, count });
  return [...codes].map((x) => `${x.slice(0, 5)}-${x.slice(5)}`);
}

export interface InviteBatch { batch: string; label: string; made: string; left: number; used: number }
export async function inviteBatches(): Promise<InviteBatch[]> {
  return (await getPool('operational').query(
    `SELECT batch, min(label) AS label, to_char(min(captured_at) AT TIME ZONE 'Africa/Johannesburg', 'FMDD FMMonth YYYY') AS made,
            count(*) FILTER (WHERE NOT used)::int AS left, count(*) FILTER (WHERE used)::int AS used
       FROM operational.invites GROUP BY batch ORDER BY min(captured_at) DESC, batch LIMIT 100`)).rows;
}

/** takes back the codes nobody has used; the used ones stay, for the count */
export async function cancelInvites(admin: string, batch: string): Promise<number> {
  const n = (await getPool('operational').query('DELETE FROM operational.invites WHERE batch = $1 AND NOT used', [batch])).rowCount ?? 0;
  if (n) await auditEvent(admin, 'invites.cancelled', { batch, count: n });
  return n;
}
