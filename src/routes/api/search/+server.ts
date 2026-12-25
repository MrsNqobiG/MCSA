import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { searchPosts } from '$lib/server/feed';

const Body = z.object({ words: z.string().trim().min(2).max(80) }).strict();

/** F33 (A16): POST, so his words are never in an address, a log or the browser's history. They are used once and not kept. */
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`search:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  return json({ ok: true, posts: await searchPosts(locals.session.accountId, parsed.data.words) }, { headers: { 'cache-control': 'private, no-store' } });
};
