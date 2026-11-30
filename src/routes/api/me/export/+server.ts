import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exportStream } from '$lib/server/rights';
import { limited } from '$lib/server/ratelimit';

/** s23 access — "Download your data": everything we hold, as one plain JSON file. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`export:${locals.session.accountId}`, 5, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  // L395: streamed, so a long access log is never one query or one string in memory
  return new Response(await exportStream(locals.session.accountId), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="mcsa-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store'
    }
  });
};
