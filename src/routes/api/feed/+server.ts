import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { feedFor } from '$lib/server/feed';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const before = url.searchParams.get('before');
  const posts = await feedFor(locals.session.accountId, {
    limit: 30,
    before: before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : undefined
  });
  return json({ ok: true, posts }, { headers: { 'cache-control': 'no-store' } });
};
