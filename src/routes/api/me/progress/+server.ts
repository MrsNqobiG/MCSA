import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { progress } from '$lib/server/progress';

/** F3: the days he showed up, his week and his milestones (N27, MJ-23, PF-06, N101). His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, progress: await progress(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
