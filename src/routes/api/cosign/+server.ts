import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';
import { myBackers } from '$lib/server/plan-backers';
import { grootmanAway } from '$lib/server/grootman-break';
import { myAsk } from '$lib/server/grootman-match';
import { myPairId, plansOf } from '$lib/server/grootman-check-in';
import { myWeekly } from '$lib/server/weekly-ask';
import { account, openTo, unlockState } from '$lib/server/dm';

/** The copies of his goals that his grootman and his crew brothers have. His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  // L769: a plain answer, as /api/me gives. The page asks this of every man who opens it, and a browser logs a refusal as an error.
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { headers: { 'cache-control': 'no-store' } });
  const me = locals.session.accountId;
  const [groot, shares, backers, away, weekly] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me), grootmanAway(me), myWeekly(me)]);
  const him = groot ? await account('handle', groot.handle) : null;
  const inboxOpen = !!him && ((await unlockState(me)).unlocked || (await openTo(me, him)).ok); // F153: or they have a conversation already, so he can write in it
  // F96: A25 offers "Message him" only when the earned inbox lets him write
  const pair = groot ? await myPairId(me) : null, plan = pair ? (await plansOf(me))[pair] ?? null : null; // F153: GM-13
  const ask = groot ? null : await myAsk(me);
  return json({ ok: true, asked: ask ? (ask.offer && !ask.offer.said ? 'offer' : 'waiting') : null, hasGrootman: !!groot, grootman: groot && { ...groot, away, pair, plan }, inboxOpen, shares, backers: [...backers.map(({ shareId, ref }) => ({ shareId, ref })), ...weekly.map((w) => ({ shareId: w.id, ref: w.ref }))] }, { headers: { 'cache-control': 'no-store' } });
};
