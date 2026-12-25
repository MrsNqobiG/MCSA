import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { myNotices } from '$lib/server/notices';

/** MS-18 — what moderators decided about him: his own notices only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, notices: await myNotices(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
