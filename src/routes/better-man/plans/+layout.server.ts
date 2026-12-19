import type { LayoutServerLoad } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';

/**
 * Batch 12 part 2 (N91, BM-09, N116, BM-07, BM-08). His Plans live encrypted on his phone; the server holds only what he
 * chose to share with his grootman, so every Plans page can show the co-sign state. Signed out → no shares, and the
 * pages say co-signing needs a sign-in. A database failure is said as such, never shown as "nothing shared".
 */
export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false, grootman: null, shares: [], sharesFailed: false };
  try {
    const [groot, shares] = await Promise.all([myGrootman(locals.session.accountId), mySharedGoals(locals.session.accountId)]);
    return {
      signedIn: true,
      grootman: groot ? groot.handle : null,
      shares: shares.map(({ shareId, title, cosignedAt, tweak }) => ({ shareId, title, cosignedAt, tweak })),
      sharesFailed: false
    };
  } catch {
    return { signedIn: true, grootman: null, shares: [], sharesFailed: true };
  }
};
