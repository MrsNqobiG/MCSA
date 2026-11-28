import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myGrootman, mySharedGoals } from '$lib/server/grootman';

/**
 * L436 — the goals he has shared with his grootman, for /goals to fetch AFTER it opens. They used to be rendered into the
 * /goals page, which the service worker keeps for a cold open with no signal (and log-out keeps the shell): his words
 * and his handle would have stayed readable on a shared phone. Here they are no-store, never kept, and carry no handle.
 */
const NO_STORE = { 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401, headers: NO_STORE });
  try {
    const [groot, shares] = await Promise.all([myGrootman(locals.session.accountId), mySharedGoals(locals.session.accountId)]);
    return json(
      { ok: true, hasGrootman: !!groot, shares: shares.map((s) => ({ shareId: s.shareId, title: s.title, cosignedAt: s.cosignedAt, tweak: s.tweak })) },
      { headers: NO_STORE }
    );
  } catch {
    return json({ ok: false, reason: 'unavailable' }, { status: 503, headers: NO_STORE });
  }
};
