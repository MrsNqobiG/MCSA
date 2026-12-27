import { notKnown } from '$lib/server/authz';
import type { LayoutServerLoad } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';
import { myBackers, whoCanBack } from '$lib/server/plan-backers';

/**
 * Batch 12 part 2 (N91, BM-09, N116, BM-07, BM-08). His Plans live encrypted on his phone; the server holds only what he
 * chose to share with his grootman or a brother from his crew (F12), so every Plans page can show the co-sign state. Signed out → no shares, and the
 * pages say co-signing needs a sign-in. A database failure is said as such, never shown as "nothing shared".
 */
export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const failed = { signedIn: true, grootman: null, brothers: [], shares: [], sharesFailed: true };
  if (notKnown(locals)) return failed; // his Plans are on his phone, so they still open
  if (!locals.session) return { signedIn: false, grootman: null, brothers: [], shares: [], sharesFailed: false };
  try {
    const me = locals.session.accountId;
    const [groot, shares, backers, brothers] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me), whoCanBack(me)]);
    return {
      signedIn: true,
      grootman: groot ? groot.handle : null,
      brothers,
      shares: [...shares.map(({ shareId, title, cosignedAt, tweak }) => ({ shareId, title, cosignedAt, tweak, brother: false, by: groot?.handle ?? null, seen: false, declined: false })), ...backers.map((b) => ({ ...b, brother: true }))],
      sharesFailed: false
    };
  } catch {
    return failed;
  }
};
