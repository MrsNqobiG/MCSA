import type { PageServerLoad } from './$types';
import { accessLogFor } from '$lib/server/access-log';

/**
 * L350 — N33 "Who has seen my record": his own list of staff reads (role, purpose, time). Signed-in only, his own
 * account only (the session decides whose list; nothing in the address can name another man). Never cached on the
 * phone or in between (Pro spec C13: clinical pages are no-store).
 */
const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' });

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false as const, lines: [] };
  // only the words he reads leave the server: never the internal kind (its name says "distress" or "report")
  const lines = (await accessLogFor(locals.session.accountId)).map((l) => ({ at: l.at, who: l.who, purpose: l.purpose, when: FMT.format(new Date(l.at)) }));
  return { signedIn: true as const, lines };
};
