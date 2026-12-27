import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { lastAlertFor } from '$lib/server/desk';
import { sweepTimeouts } from '$lib/server/triage';

// a plain page: the app's own code is not loaded here
export const csr = false;

/** PR-07 — where a tap on an on-call alert lands: what became of the request he was alerted about. No name, no words. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  await sweepTimeouts();
  return { ...(await lastAlertFor(me.accountId)), now: Date.now() };
};
