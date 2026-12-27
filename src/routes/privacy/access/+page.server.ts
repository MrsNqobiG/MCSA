import { notKnown } from '$lib/server/authz';
import type { PageServerLoad } from './$types';
import { FMT_DATE_TIME } from '$lib/sa-time';
import { accessLogFor } from '$lib/server/access-log';

/**
 * L350 — N33 "Who has seen my record": his own list of staff reads (role, purpose, time). Signed-in only, his own
 * account only (the session decides whose list; nothing in the address can name another man). Never cached on the
 * phone or in between (Pro spec C13: clinical pages are no-store).
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (notKnown(locals)) return { state: 'failed' as const, lines: [] };
  if (!locals.session) return { state: 'signed_out' as const, lines: [] };
  // only the words he reads leave the server: never the internal kind (its name says "distress" or "report")
  const log = await accessLogFor(locals.session.accountId).catch(() => null);
  if (!log) return { state: 'failed' as const, lines: [] }; // never an empty list: that would say nobody has looked
  const lines = log.map((l) => ({ at: l.at, who: l.who, purpose: l.purpose, when: FMT_DATE_TIME.format(new Date(l.at)) }));
  return { state: 'ok' as const, lines };
};
