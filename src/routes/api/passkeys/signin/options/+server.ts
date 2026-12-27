import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { openPending } from '$lib/server/mfa';
import { authenticationOptions, relyingParty } from '$lib/server/passkeys';
import { overLimit } from '$lib/server/ratelimit';

/**
 * L74 — sign-in step two with a passkey. Like /mfa, it runs BEFORE any session exists: the passphrase
 * step left the encrypted ten-minute mcsa_mfa token naming the account. The same failure budget as the
 * 6-digit code (L51: six failures in five minutes) covers passkey failures.
 */
type Pending = { accountId: string; handle: string; exp: number };

export const POST: RequestHandler = async ({ cookies, url }) => {
  const p = openPending<Pending>('sign-in', cookies.get('mcsa_mfa'));
  if (!p) return json({ ok: false, reason: 'no_pending_signin' }, { status: 401 });
  if (await overLimit(`mfa:${p.accountId}`, 6)) return json({ ok: false, reason: 'rate_limited' }, { status: 429 });
  const options = await authenticationOptions(p.accountId, relyingParty(url));
  if (!options) return json({ ok: false, reason: 'no_passkey' }, { status: 404 });
  return json({ ok: true, options });
};
