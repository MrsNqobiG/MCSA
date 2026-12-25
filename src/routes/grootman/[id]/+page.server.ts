import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { menteeShares } from '$lib/server/grootman';

/**
 * L433 — one of his men, and the goals that man chose to share. The mentorship in the URL must be HIS (menteeShares returns
 * null otherwise → 404). It only reads: every answer is given on the goal's own page (N117), so there is one place to answer.
 */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/grootman/${params.id}`)}`);
  setHeaders({ 'cache-control': 'no-store' });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) throw error(404, 'Not one of your men');
  const m = await menteeShares(locals.session.accountId, params.id);
  if (!m) throw error(404, 'Not one of your men');
  return { handle: m.handle, shares: m.shares.filter((s) => !s.declinedAt).map(({ shareId, title, step, daysShowedUp, cosignedAt, tweak }) => ({ shareId, title, step, daysShowedUp, signed: !!cosignedAt, suggested: !!tweak })) };
};
