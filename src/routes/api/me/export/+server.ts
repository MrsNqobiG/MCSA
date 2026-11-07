import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exportData } from '$lib/server/rights';
import { limited } from '$lib/server/ratelimit';

/** s23 access — "Download your data": everything we hold, as one plain JSON file. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`export:${locals.session.accountId}`, 5, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const data = await exportData(locals.session.accountId);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="mcsa-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store'
    }
  });
};
