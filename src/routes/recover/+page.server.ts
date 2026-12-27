import { fail } from '@sveltejs/kit';
import { notKnown } from '$lib/server/authz';
import type { Actions } from './$types';
import { recoverWithCode, regenerateRecoveryCodes } from '$lib/server/identity';
import { storeConfigured } from '$lib/server/db';
import { setSessionCookie } from '$lib/server/http';
import { MAX_PASSPHRASE } from '$lib/server/auth';
import { log } from '$lib/server/log';
import { limited } from '$lib/server/ratelimit';
import { canonicalHandle } from '$lib/server/handle';
import { whyNotHim } from '$lib/server/confirm';

const NOT_HIM = { // ⟦COPY-UNREVIEWED⟧
  passphrase_needed: 'Type your passphrase to get new codes.',
  passphrase_wrong: 'That is not your passphrase. The codes you have still work.',
  rate_limited: 'Too many tries. Wait 15 minutes and try again. The codes you have still work.'
};

/**
 * Recovery (Gate 0.4 as revised): handle + any unused recovery code + a new passphrase.
 * The code is burned, every old session is revoked, he is signed in with a fresh one, and
 * told how many codes remain. When he is down to one he is prompted to get a fresh set
 * (shown once). Plain forms: works with JavaScript disabled.
 */
export const actions: Actions = {
  recover: async ({ request, cookies }) => {
    if (!storeConfigured('operational')) return fail(503, { message: 'Accounts are unavailable right now. The help button still works.' });
    const form = await request.formData();
    const handle = String(form.get('handle') ?? '').trim().slice(0, 24);
    const code = String(form.get('code') ?? '').trim().slice(0, 40);
    const newPassphrase = String(form.get('passphrase') ?? '');
    if (newPassphrase.length < 8) return fail(400, { message: 'Make the new passphrase at least 8 characters.', handle });
    if (newPassphrase.length > MAX_PASSPHRASE) return fail(400, { message: `Make the new passphrase ${MAX_PASSPHRASE} characters or shorter. Your code is not used.`, handle }); // ⟦COPY-UNREVIEWED⟧
    const canon = canonicalHandle(handle); // L112: a handle that cannot exist gets the same one message, before any limiter key
    if (!canon) return fail(400, { message: 'That handle and code do not match, or the code has been used already.', handle });
    if (await limited(`recover:${canon}`, 3, 60 * 60 * 1000)) return fail(429, { message: 'Too many tries for this handle. Wait an hour and try again.', handle });
    const res = await recoverWithCode({ handle, code, newPassphrase }).catch(() => null);
    if (!res) { // F297: a fault on our side, and it may have been after his new passphrase was saved
      log.error('recovery_failed', {});
      return fail(503, { message: 'Something went wrong on our side. Your passphrase may be changed already. Try signing in with your new passphrase. If that does not work, use this code again.', handle }); // ⟦COPY-UNREVIEWED⟧
    }
    // one message for every failure — never reveal whether the handle exists
    if (!res.ok) return fail(400, { message: 'That handle and code do not match, or the code has been used already.', handle });
    setSessionCookie(cookies, res.sessionId, canon); // L795: a log-out another man left stopped here is finished, his own stays stopped (private-wipe.js beginClearing)
    return { recovered: true, remaining: res.remaining };
  },

  // F69: his passphrase first. New codes cancel the ones he saved, and whoever holds them can set a new passphrase.
  regenerate: async ({ locals, request }) => {
    if (notKnown(locals)) return fail(503, { renew: true, message: 'We could not make new codes just now. The codes you have still work. Try again.' });
    if (!locals.session) return fail(401, { message: 'Sign in first.' });
    const no = await whyNotHim(locals.session, (await request.formData()).get('passphrase'));
    if (no) return fail(no.status, { renew: true, message: NOT_HIM[no.reason] });
    const codes = await regenerateRecoveryCodes(locals.session.accountId);
    return { recovered: true, remaining: 5, codes };
  }
};
