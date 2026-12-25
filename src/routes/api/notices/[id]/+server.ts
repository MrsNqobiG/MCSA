import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { openNotice } from '$lib/server/notices';

/** MS-19 — one of his own notices; opening it marks it read. */
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const notice = await openNotice(locals.session.accountId, params.id);
  return json(notice ? { ok: true, notice } : { ok: false, reason: 'not_found' }, { status: notice ? 200 : 404, headers: { 'cache-control': 'no-store' } });
};
