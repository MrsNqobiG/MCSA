import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';
import { myBackers } from '$lib/server/plan-backers';

/** The copies of his goals that his grootman and his crew brothers have. His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  // L769: a plain answer, as /api/me gives. The page asks this of every man who opens it, and a browser logs a refusal as an error.
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { headers: { 'cache-control': 'no-store' } });
  const me = locals.session.accountId;
  const [groot, shares, backers] = await Promise.all([myGrootman(me), mySharedGoals(me), myBackers(me)]);
  return json({ ok: true, hasGrootman: !!groot, shares, backers: backers.map(({ shareId, ref }) => ({ shareId, ref })) }, { headers: { 'cache-control': 'no-store' } });
};
