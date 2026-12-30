import type { PageServerLoad } from './$types';
import { publicPro } from '$lib/server/experts';

/** N110 (F386): one professional's card, at an address a man can send. Anybody may open it, as with the list. Nothing here counts or keeps who opened it, or who sent it. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  try { const pro = await publicPro(params.handle); return { state: pro ? ('ok' as const) : ('gone' as const), pro, signedIn: !!locals.session, mine: !!pro && locals.session?.handle === pro.handle }; } catch { return { state: 'down' as const, pro: null, signedIn: false, mine: false }; }
};
