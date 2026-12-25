import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';
import { myBackers } from '$lib/server/plan-backers';
import { grootmanAway } from '$lib/server/grootman-break';
import { myAsk } from '$lib/server/grootman-match';
import { unlockState } from '$lib/server/dm';

/** The copies of his goals that his grootman and his crew brothers have. His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId;
  const [groot, shares, backers, away] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me), grootmanAway(me)]);
  const inboxOpen = groot ? (await unlockState(me)).unlocked : false; // F96: A25 offers "Message him" only when the earned inbox lets him write
  const ask = groot ? null : await myAsk(me);
  return json({ ok: true, asked: ask ? (ask.offer && !ask.offer.said ? 'offer' : 'waiting') : null, hasGrootman: !!groot, grootman: groot && { ...groot, away }, inboxOpen, shares, backers: backers.map(({ shareId, ref }) => ({ shareId, ref })) }, { headers: { 'cache-control': 'no-store' } });
};
