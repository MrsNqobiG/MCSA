import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';
import { grootmanAway } from '$lib/server/grootman-break';
import { myBackers, whoCanBack } from '$lib/server/plan-backers';
import { myWeekly } from '$lib/server/weekly-ask';
import { limited } from '$lib/server/ratelimit';

/**
 * F54 (N91, BM-09, N116, BM-07, BM-08): the co-sign news for his Plans pages: who he may ask, and where each request
 * stands. His own only; the session decides whose. The pages ask for it after they open, so a Plans page holds nothing
 * of his when it is served, and opens with no signal (his Plans live on his phone). Signed out is an answer, not an error.
 */
const NONE = { grootman: null, brothers: [], shares: [] };
export const GET: RequestHandler = async ({ locals }) => {
  const headers = { 'cache-control': 'no-store' };
  if (!locals.session) return json({ signedIn: false, sharesFailed: false, ...NONE }, { headers });
  const me = locals.session.accountId;
  if (await limited(`cosign-news:${me}`, 120, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429, headers });
  try {
    const [groot, shares, backers, brothers, away, weekly] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me), whoCanBack(me), grootmanAway(me), myWeekly(me)]);
    return json({
      signedIn: true, sharesFailed: false, grootman: groot ? groot.handle : null, ...(groot && away ? { grootmanAway: true } : {}), brothers,
      weekly: weekly.filter((w) => w.by).map(({ id, ref, days }) => ({ id, ref, days })),
      shares: [...shares.map(({ shareId, title, cosignedAt, declinedAt, tweak, by }) => ({ shareId, title, cosignedAt, tweak, brother: false, by, seen: false, declined: !!declinedAt })), ...backers.map((b) => ({ ...b, brother: true }))]
    }, { headers });
  } catch {
    return json({ signedIn: true, sharesFailed: true, ...NONE }, { headers }); // said as such, never shown as "nothing shared"
  }
};
