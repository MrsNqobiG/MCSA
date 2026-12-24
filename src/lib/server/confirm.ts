import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { passphraseStep, MEMBER_PASSPHRASE_TRIES, PASSPHRASE_WINDOW_MS, type SessionInfo } from './auth';
import { guardedAttempt } from './ratelimit';

const Passphrase = z.string().min(1).max(200); // the same bound as sign-up

/**
 * SG3 — is it still him? An open session is what someone holding his unlocked phone has, so a copy of his data, the
 * deletion of his account and new recovery codes (F69) ask for his passphrase again. Null when it is his; otherwise why not.
 * Checked through the sign-in step, so it is never an extra place to guess a member's passphrase. Its own count of five
 * comes first, because that step only delays staff (L112) and here a staff phone needs a hard stop too; staff can
 * still sign in after it.
 */
export async function whyNotHim(session: Pick<SessionInfo, 'accountId' | 'handle'>, given: unknown): Promise<{ status: 403 | 429; reason: 'passphrase_needed' | 'passphrase_wrong' | 'rate_limited' } | null> {
  const p = Passphrase.safeParse(given);
  if (!p.success) return { status: 403, reason: 'passphrase_needed' };
  let locked = false;
  const g = await guardedAttempt(`confirm:${session.accountId}`, MEMBER_PASSPHRASE_TRIES, PASSPHRASE_WINDOW_MS, async () => {
    const step = await passphraseStep(session.handle, p.data);
    locked = step.kind === 'limited';
    return { ok: step.kind === 'ok' && step.who.accountId === session.accountId };
  });
  if (g.limited || locked) return { status: 429, reason: 'rate_limited' };
  return g.result.ok ? null : { status: 403, reason: 'passphrase_wrong' };
}

/** The same, as the refusal an /api address sends. */
export async function refuseUnlessHim(session: Pick<SessionInfo, 'accountId' | 'handle'>, given: unknown): Promise<Response | null> {
  const no = await whyNotHim(session, given);
  return no && json({ ok: false, reason: no.reason, ...(no.status === 429 ? { helpUrl: '/help' } : {}) }, { status: no.status });
}
