import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import cfg from '../../../../config/walls.v0.json';
import { askQuestion, passItDown } from '$lib/server/walls';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const bad = () => json({ ok: false, reason: 'bad_request' }, { status: 400 });
const fresh = { headers: { 'cache-control': 'no-store' } };
const Question = z.strictObject({ body: z.string().trim().min(8).max(cfg.passdown.maxLength), clientRef: z.string().uuid().optional() });

/** N97 — a page of questions, newest first, each with its first answers. An answer is a reply (POST /api/posts). */
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return signedOut();
  return json({ ok: true, ...(await passItDown(locals.session.accountId, url.searchParams.get('after'))) }, fresh);
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`post:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return tooMany();
  const q = Question.safeParse(await request.json().catch(() => null));
  if (!q.success) return bad();
  const r = await askQuestion(locals.session.accountId, q.data.body, q.data.clientRef);
  return r.ok ? json({ ok: true, postId: r.postId, helpUrl: '/help' }) : json(r, { status: 400 });
};
