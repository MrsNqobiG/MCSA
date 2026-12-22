import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { createPost } from '$lib/server/posts';
import { limited } from '$lib/server/ratelimit';

const Body = z.object({ roomId: z.string().min(1).max(32), body: z.string().min(1).max(5000), parentId: z.string().uuid().optional(), rally: z.boolean().optional(), visibility: z.enum(['room', 'public', 'trusted']).optional(), repliesClosed: z.boolean().optional(), clientRef: z.string().uuid().optional() });

/**
 * Publish a post. It is ALWAYS published; the lexicon can only add a human-review item
 * afterwards (never block, never hide). The response deliberately says nothing about
 * categories or tiers — he is never told he was "flagged" (MDR Step 8 per the operator).
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`post:${locals.session.accountId}`, 30, 10 * 60 * 1000)) {
    return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await createPost({ accountId: locals.session.accountId, ...parsed.data });
  if (!res.ok) return json(res, { status: 400 });
  return json({ ok: true, postId: res.postId, helpUrl: '/help' });
};
