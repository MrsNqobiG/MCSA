import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listBlocked } from '$lib/server/dm';

/** N37 — his own blocked list (handles only). Blocking and unblocking stay on POST /api/dm. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, me: locals.session.handle, handles: await listBlocked(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
