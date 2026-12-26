import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { onePost, editPost, deletePost, setRepliesClosed, setShowCounts, MAX_BODY } from '$lib/server/one-post';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const Change = z.union([z.strictObject({ body: z.string().max(MAX_BODY), was: z.string().max(MAX_BODY).optional() }), z.strictObject({ replies: z.enum(['open', 'closed']) }), z.strictObject({ showCounts: z.boolean() })]);

/** N8 — one post and a page of its replies (?after=<cursor>), only for a man who may see it. */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.session) return signedOut();
  const post = await onePost(locals.session.accountId, params.id, url.searchParams.get('after'));
  // F227 (PR-31): only a verified professional is offered the way to ask for what it said before
  const askEdits = !!post?.edited && !post.mine && locals.session.role === 'expert' && locals.session.expertStatus === 'verified';
  return json(post ? { ok: true, post: askEdits ? { ...post, askEdits } : post } : { ok: false, reason: 'not_found' }, { status: post ? 200 : 404, headers: { 'cache-control': 'no-store' } });
};

/** MJ-12 / MJ-11 — the author changes his words, or turns replies off or on, or shows his counts. */
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return signedOut();
  const me = locals.session.accountId;
  if (await limited(`post-edit:${me}`, 60, 10 * 60 * 1000)) return tooMany();
  const parsed = Change.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = 'body' in parsed.data ? await editPost(me, params.id, parsed.data.body, parsed.data.was)
    : 'showCounts' in parsed.data ? await setShowCounts(me, params.id, parsed.data.showCounts) : await setRepliesClosed(me, params.id, parsed.data.replies === 'closed');
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : res.reason === 'empty' || res.reason === 'too_long' ? 400 : 409 });
};

/** MJ-13 — the author deletes his post, any time. */
export const DELETE: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return signedOut();
  if (await limited(`post-delete:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return tooMany();
  const res = await deletePost(locals.session.accountId, params.id);
  return json(res, { status: res.ok ? 200 : 404 });
};
