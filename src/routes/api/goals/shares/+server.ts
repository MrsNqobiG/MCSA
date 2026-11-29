import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { mySharesForPage } from '$lib/server/grootman';

/**
 * L436 — the goals he has shared with his grootman, for /goals to fetch AFTER it opens. They used to be rendered into the
 * /goals page, which the service worker keeps for a cold open with no signal (and log-out keeps the shell): his words
 * and his handle would have stayed readable on a shared phone. Here they are no-store, never kept, and carry no handle. Every share is listed, even under an ended mentorship (current: false), so he can always stop it.
 */
const NO_STORE = { 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ locals }) => {
  // L649: a failed session lookup is "we couldn't check", never "signed out" (he would be told to sign in while signed in)
  if (!locals.session && locals.sessionError) return json({ ok: false, reason: 'unavailable' }, { status: 503, headers: NO_STORE });
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401, headers: NO_STORE });
  try {
    return json({ ok: true, ...(await mySharesForPage(locals.session.accountId)) }, { headers: NO_STORE });
  } catch {
    return json({ ok: false, reason: 'unavailable' }, { status: 503, headers: NO_STORE });
  }
};
