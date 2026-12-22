import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { FEED_PLACE, feedPage } from '$lib/server/feed';
import { stickersOn } from '$lib/server/stickers';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const after = url.searchParams.get('after') ?? undefined; // F28: older posts, from where the last page ended
  if (after !== undefined && !FEED_PLACE.test(after)) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const { posts, next } = await feedPage(locals.session.accountId, { limit: 30, after });
  // L625: stickers per category on each post (never who sent them). F4: how many only where the reactions' counts are seen;
  // otherwise the kinds alone, in ABC order, so the order says nothing either
  const st = await stickersOn(posts.map((p) => p.id)).catch(() => ({} as Record<string, { label: string; n: number }[]>));
  return json({ ok: true, next, posts: posts.map((p) => ({ ...p, stickers: p.respectN !== null ? st[p.id] ?? [] : (st[p.id] ?? []).map((x) => ({ label: x.label, n: null })).sort((a, b) => a.label.localeCompare(b.label)) })) }, { headers: { 'cache-control': 'no-store' } });
};
