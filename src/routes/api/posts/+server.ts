import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { createPost } from '$lib/server/posts';
import { deletePostByRef } from '$lib/server/one-post';
import { limited } from '$lib/server/ratelimit';
import { CARD } from '$lib/share-card.js';

const Body = z.object({ as: z.string().max(64).optional(), roomId: z.string().min(1).max(32), body: z.string().min(1).max(5000), parentId: z.string().uuid().optional(), card: z.string().regex(CARD).optional(), rally: z.boolean().optional(), visibility: z.enum(['room', 'public', 'trusted']).optional(), repliesClosed: z.boolean().optional(), clientRef: z.string().uuid().optional() });

// COPY-UNREVIEWED: what the composer and the rally say; F5: for a pause their box has "See why" and Help
const WHY = {
  held: 'Waiting for a person to look at it. Only you can see this post for now. Your notifications say why.', // F196
  rate_limited: 'Not posted: that is a lot in a short time. Your words are still here. Try again in a few minutes.',
  paused: 'Not posted: a moderator paused your posting in this room for now. Your words are still here.',
  replies_closed: 'Not posted: replies are closed on this post. Your words are still here.'
};

/**
 * Publish a post. It is ALWAYS saved, and published at once unless a fixed rule its room's moderator turned on makes it wait for a person (F196); the lexicon can only add a human-review item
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
  const { as, ...post } = parsed.data;
  if (as !== undefined && as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 }); // F32: kept on the phone by another man
  const res = await createPost({ accountId: locals.session.accountId, ...post });
  if (!res.ok) return json({ ...res, helpUrl: '/help', ...(res.reason === 'paused' ? { message: parsed.data.parentId ? WHY.paused : `${WHY.paused} You can pick another room.` } : res.reason === 'replies_closed' ? { message: WHY.replies_closed } : {}) }, { status: 400 });
  return json({ ok: true, postId: res.postId, helpUrl: '/help', ...(res.held ? { held: true, message: WHY.held } : {}) });
};

const Gone = z.object({ clientRef: z.string().uuid(), roomId: z.string().min(1).max(32), as: z.string().max(64) }).strict();
/** F32: he took back a post whose answer had got lost. If it landed, it goes, by the same road as his own delete; if not, it never will. */
export const DELETE: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Gone.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (parsed.data.as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  if (await limited(`post-gone:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  await deletePostByRef(locals.session.accountId, parsed.data.clientRef, parsed.data.roomId);
  return json({ ok: true });
};
