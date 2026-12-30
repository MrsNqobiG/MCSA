import type { PageServerLoad } from './$types';
import { FMT_DATE_TIME } from '$lib/sa-time';
import { pagesOf } from '$lib/server/http';
import { ACCESS_PAGE, accessLogFor } from '$lib/server/access-log';

/**
 * L350 — N33 "Who has seen my record": his own list of staff reads (role, purpose, time). Signed-in only, his own
 * account only (the session decides whose list; nothing in the address can name another man). Never cached on the
 * phone or in between (Pro spec C13: clinical pages are no-store).
 */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false as const, next: null, lines: [] };
  // only the words he reads leave the server: never the internal kind (its name says "distress" or "report")
  const pages = pagesOf(url), most = ACCESS_PAGE * pages, all = await accessLogFor(locals.session.accountId, most + 1);
  const lines = all.slice(0, most).map((l) => ({ at: l.at, who: l.who, purpose: l.purpose, when: FMT_DATE_TIME.format(new Date(l.at)) }));
  return { signedIn: true as const, next: all.length > most ? pages + 1 : null, lines };
};
