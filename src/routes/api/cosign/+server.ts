import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';

/** The copies of his goals that his grootman has. His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId;
  const [groot, shares] = await Promise.all([myGrootman(me), mySharedGoals(me)]);
  return json({ ok: true, hasGrootman: !!groot, shares, backers: [] }, { headers: { 'cache-control': 'no-store' } });
};
