import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { pausedNow } from '$lib/server/grootman-pause';
import { menteeShares } from '$lib/server/grootman';
import { plansOf } from '$lib/server/grootman-check-in';
import { weeklyFor } from '$lib/server/weekly-ask';
import { manView, menNow } from '$lib/server/grootman-man';

/**
 * L433 — one of his men, and the goals that man chose to share. The mentorship in the URL must be HIS (menteeShares returns
 * null otherwise → 404). It only reads: every answer is given on the goal's own page (N117), so there is one place to answer.
 */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(`/grootman/${params.id}`)}`);
  setHeaders({ 'cache-control': 'no-store' });
  if (await pausedNow(locals.session.accountId)) throw redirect(303, '/grootman'); // GM-33 (F160): that page says why nothing here opens
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) throw error(404, 'Not one of your men');
  const me = locals.session.accountId, [m, him, plans, now, weekly] = await Promise.all([menteeShares(me, params.id), manView(me, params.id), plansOf(me), menNow(me), weeklyFor(me)]);
  if (!m || !him) throw error(404, 'Not one of your men');
  return { handle: m.handle, him, plan: plans[params.id] ?? null, tasks: now[params.id]?.tasks ?? 0, weekly: weekly[params.id] ?? [], shares: m.shares.filter((s) => !s.declinedAt).map(({ shareId, title, step, daysShowedUp, cosignedAt, tweak, news }) => ({ news: news && { days: news.days, stands: news.stands }, shareId, title, step, daysShowedUp, signed: !!cosignedAt, suggested: !!tweak })) };
};
