import type { PageServerLoad } from './$types';
import { deletionGraceDays } from '$lib/server/rights';
import { BYE_COOKIE } from '$lib/server/goodbye';

/** F34: his ticket and counts are used once. Opened any other way, the page is plain. */
export const load: PageServerLoad = ({ cookies, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const at = /^([\w-]{20,64})\.(\d{1,7}(?:-\d{1,7}){4})$/.exec(cookies.get(BYE_COOKIE) ?? '');
  cookies.delete(BYE_COOKIE, { path: '/goodbye' });
  return { days: deletionGraceDays(), ticket: at?.[1] ?? '', gave: at ? at[2].split('-').map(Number) : [] };
};
