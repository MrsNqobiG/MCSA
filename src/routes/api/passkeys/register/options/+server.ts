import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isStaff } from '$lib/server/authz';
import { mfaRequiredFor } from '$lib/server/mfa';
import { registrationOptions, relyingParty } from '$lib/server/passkeys';
import { limited } from '$lib/server/ratelimit';

/**
 * L74 — start enrolling a passkey. STAFF only (operator, 1 Oct: members wait for U26): a signed-in
 * verified expert, moderator or admin. Same gate as /mfa/enrol; an enrolled member of staff may add
 * a second passkey. The origin check on /api writes (hooks.server.ts) applies.
 */
const STAFF = ['expert', 'moderator', 'admin'] as const;

export const POST: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) throw error(401, 'sign in first');
  if (!isStaff(locals.session, STAFF) || !mfaRequiredFor(locals.session)) throw error(403, 'privileged role required');
  if (await limited(`passkey-enrol:${locals.session.accountId}`, 10, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited' }, { status: 429 });
  return json({ ok: true, options: await registrationOptions(locals.session.accountId, locals.session.handle, relyingParty(url)) });
};
