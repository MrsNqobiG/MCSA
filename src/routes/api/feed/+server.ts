import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { feedFor } from '$lib/server/feed';
import { stickersOn } from '$lib/server/stickers';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const before = url.searchParams.get('before');
  const posts = await feedFor(locals.session.accountId, {
    limit: 30,
    before: before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : undefined
  });
  // L625: sticker counts per category on each post (never who sent them), for A4's card
  const st = await stickersOn(posts.map((p) => p.id)).catch(() => ({} as Record<string, { label: string; n: number }[]>));
  return json({ ok: true, posts: posts.map((p) => ({ ...p, stickers: st[p.id] ?? [] })) }, { headers: { 'cache-control': 'no-store' } });
};
