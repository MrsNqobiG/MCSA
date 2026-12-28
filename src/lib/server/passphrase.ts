import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { MAX_PASSPHRASE, type SessionInfo } from './auth';
import { whyNotHim } from './confirm';

export const MIN_PASSPHRASE = 8;
type No = 'passphrase_needed' | 'passphrase_wrong' | 'rate_limited' | 'too_short' | 'too_long' | 'same' | 'signed_out';

/**
 * L1134 (N40): a new passphrase, with the one he has. An open session is not proof that it is him (confirm.ts), so the old one is
 * asked for, with the same five tries. The passphrase, the end of every other sign-in and a new id for this one go together or
 * not at all. The new id lasts no longer than the old one did: this is no way round a staff member's second step.
 */
export async function changePassphrase(me: Pick<SessionInfo, 'id' | 'accountId' | 'handle'>, now: string, next: string): Promise<{ ok: true; sessionId: string } | { ok: false; reason: No }> {
  if (next.length < MIN_PASSPHRASE) return { ok: false, reason: 'too_short' };
  if (next.length > MAX_PASSPHRASE) return { ok: false, reason: 'too_long' };
  const op = getPool('operational');
  const was = (await op.query('SELECT pass_hash FROM operational.accounts WHERE id = $1', [me.accountId])).rows[0]?.pass_hash;
  const no = await whyNotHim(me, now);
  if (no) return { ok: false, reason: no.reason };
  if (now === next) return { ok: false, reason: 'same' };
  const hash = await argon2.hash(next, { type: argon2.argon2id }), sessionId = randomBytes(32).toString('base64url');
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    // the passphrase he proved is still the one that stands: a change or a recovery in the same moment wins
    const set = await client.query('UPDATE operational.accounts SET pass_hash = $2 WHERE id = $1 AND pass_hash = $3', [me.accountId, hash, was]);
    if (!set.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'passphrase_wrong' }; }
    const ended = await client.query('DELETE FROM operational.sessions WHERE account_id = $1 RETURNING id, expires_at, expires_at > now() AS live', [me.accountId]);
    const here = ended.rows.find((s) => s.id === me.id && s.live);
    if (!here) { await client.query('ROLLBACK'); return { ok: false, reason: 'signed_out' }; }
    await client.query('INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, $3)', [sessionId, me.accountId, here.expires_at]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(me.accountId, 'auth.passphrase_changed', {});
  return { ok: true, sessionId };
}
