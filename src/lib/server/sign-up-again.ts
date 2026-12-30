import { getPool } from './db';
import { passphraseStep, createSession } from './auth';
import { currentConsents, recordConsent, regenerateRecoveryCodes, type SignUpResult } from './identity';
import { canonicalHandle } from './handle';
import { SWITCH_PURPOSES } from './consent-wording';

/** L1107 (N3: "lost reply, the codes shown again for 10 minutes"). */
export const AGAIN_MINUTES = 10;

/**
 * His account was made but the answer never reached him: the same handle and passphrase, typed again within ten minutes,
 * let him in and give him five codes. The first five are only kept as hashes, so they cannot be shown again: they are
 * replaced. The passphrase goes through the ordinary sign-in step, with its limits. Members only, and only while he has
 * no second step. What he chose THIS time is what counts, so an answer he changed in between is recorded too.
 */
export async function signUpAgain(input: { handle: string; passphrase: string; consents: boolean[] }): Promise<Extract<SignUpResult, { ok: true }> | null> {
  const canon = canonicalHandle(input.handle);
  if (!canon) return null;
  const op = getPool('operational');
  const young = await op.query(
    `SELECT handle FROM operational.accounts WHERE lower(handle) = $1 AND role = 'member' AND created_at > now() - make_interval(mins => $2)`, [canon, AGAIN_MINUTES]);
  if (!young.rowCount) return null;
  const step = await passphraseStep(canon, input.passphrase);
  if (step.kind === 'limited' || step.kind === 'bad' || step.who.mfaEnrolled) return null;
  const { accountId } = step.who;
  const now = await currentConsents(accountId);
  for (const [i, p] of SWITCH_PURPOSES.entries()) if (Boolean(now[p]) !== (input.consents[i] === true)) await recordConsent(accountId, p, input.consents[i] === true);
  const recoveryCodes = await regenerateRecoveryCodes(accountId);
  await op.query('DELETE FROM operational.sessions WHERE account_id = $1', [accountId]); // the one he never got
  return { ok: true, accountId, handle: young.rows[0].handle, sessionId: await createSession(accountId), recoveryCodes };
}
