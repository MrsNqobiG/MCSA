import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { createPost } from '$lib/server/posts';
import { limited } from '$lib/server/ratelimit';

const Body = z.object({ roomId: z.string().min(1).max(32), body: z.string().min(1).max(5000), parentId: z.string().uuid().optional(), rally: z.boolean().optional(), visibility: z.enum(['room', 'public', 'trusted']).optional(), repliesClosed: z.boolean().optional(), clientRef: z.string().uuid().optional() });

// COPY-UNREVIEWED: what the composer and the rally say; F5: for a pause their box has "See why" and Help
const WHY = {
  rate_limited: 'Not posted: that is a lot in a short time. Your words are still in the box. Try again in a few minutes.',
  paused: 'Not posted: a moderator paused your posting in this room for now. Your words are still in the box.',
  replies_closed: 'Not posted: replies are closed on this post. Your words are still in the box.'
};

/**
 * Publish a post. It is ALWAYS published; the lexicon can only add a human-review item
 * afterwards (never block, never hide). F5: the one refusal is a moderator's own pause of this man in this room. The response deliberately says nothing about
 * categories or tiers — he is never told he was "flagged" (MDR Step 8 per the operator).
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`post:${locals.session.accountId}`, 30, 10 * 60 * 1000)) {
    return json({ ok: false, reason: 'rate_limited', message: WHY.rate_limited, helpUrl: '/help' }, { status: 429 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await createPost({ accountId: locals.session.accountId, ...parsed.data });
  if (!res.ok) return json({ ...res, helpUrl: '/help', ...(res.reason === 'paused' ? { message: parsed.data.parentId ? WHY.paused : `${WHY.paused} You can pick another room.` } : res.reason === 'replies_closed' ? { message: WHY.replies_closed } : {}) }, { status: 400 });
  return json({ ok: true, postId: res.postId, helpUrl: '/help' });
};
