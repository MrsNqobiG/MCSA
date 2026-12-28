import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { z } from 'zod';
import { MAX_PASSPHRASE } from '$lib/server/auth';
import { whyNotHim } from '$lib/server/confirm';
import { getPool } from '$lib/server/db';
import { setSessionCookie } from '$lib/server/http';
import { regenerateRecoveryCodes } from '$lib/server/identity';
import { log } from '$lib/server/log';
import { changePassphrase, MIN_PASSPHRASE } from '$lib/server/passphrase';

/** N40 (L1134): a new passphrase or five new codes, each only with the passphrase he has now. Plain forms: works with no scripts. ⟦COPY-UNREVIEWED⟧ */
export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.session) return { state: locals.sessionUnknown ? 'error' as const : 'signed_out' as const, handle: '', left: 0 };
  const { rows } = await getPool('operational').query('SELECT count(*)::int AS n FROM operational.recovery_codes WHERE account_id = $1 AND used_at IS NULL', [locals.session.accountId]);
  return { state: 'ok' as const, handle: locals.session.handle, left: rows[0].n as number };
};

const NO = {
  passphrase_needed: 'Type the passphrase you have now.',
  passphrase_wrong: 'That is not the passphrase you have now.',
  rate_limited: 'Too many tries. Wait 15 minutes and try again.',
  too_short: `Make the new one at least ${MIN_PASSPHRASE} characters.`,
  too_long: `Make the new one ${MAX_PASSPHRASE} characters or shorter.`,
  same: 'That is the one you have already. Pick a new one.',
  signed_out: 'You are signed out. Sign in and try again.'
};
const text = z.string().max(4000).catch('');

export const actions: Actions = {
  change: async ({ locals, request, cookies }) => {
    if (!locals.session) return fail(401, { what: 'change' as const, message: `${NO.signed_out} Nothing has changed.` });
    const f = await request.formData();
    const r = await changePassphrase(locals.session, text.parse(f.get('now')), text.parse(f.get('next'))).catch(() => null);
    if (!r) {
      log.error('passphrase_change_failed', {});
      return fail(503, { what: 'change' as const, message: "Something went wrong on our side, so we can't say which passphrase stands. When you sign in, try the new one first, then the old one." });
    }
    if (!r.ok) return fail(r.reason === 'rate_limited' ? 429 : 400, { what: 'change' as const, message: `${NO[r.reason]} Nothing has changed.` });
    setSessionCookie(cookies, r.sessionId, locals.session.handle);
    return { what: 'change' as const, done: true };
  },
  codes: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { what: 'codes' as const, message: NO.signed_out });
    const no = await whyNotHim(locals.session, text.parse((await request.formData()).get('now')));
    if (no) return fail(no.status, { what: 'codes' as const, message: `${NO[no.reason]} The codes you have still work.` });
    return { what: 'codes' as const, codes: await regenerateRecoveryCodes(locals.session.accountId) };
  }
};
