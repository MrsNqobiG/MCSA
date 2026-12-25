import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkedInToday, menToday } from '$lib/server/checkin-today';
import { hasConsent } from '$lib/server/identity';
import { limited } from '$lib/server/ratelimit';

/** F40 (MJ-02): how many men checked in today, only for a man who did so himself and whose yes to it still stands. No man, no feeling, no province. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId;
  if (await limited(`checkin-today:${me}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const mine = (await hasConsent(me, 'special_info_feelings')) && (await checkedInToday(me));
  return json({ ok: true, mine, men: mine ? await menToday() : null }, { headers: { 'cache-control': 'no-store' } });
};
