import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { answer, request as one } from '$lib/server/talk';
import { limited } from '$lib/server/ratelimit';

/** MS-02..MS-04 — one request, for the two men in it (GET); Yes, Not now or Withdraw (POST { say }). */
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const r = await one(locals.session.accountId, params.id);
  return r ? json({ ok: true, request: r }, { headers: { 'cache-control': 'no-store' } }) : json({ ok: false, reason: 'not_found' }, { status: 404 });
};
export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`talk-answer:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const b = z.object({ say: z.enum(['yes', 'not_now', 'withdrawn']) }).strict().safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await answer(locals.session.accountId, params.id, b.data.say);
  return json(r, { status: r.ok ? 200 : r.reason === 'not_found' ? 404 : 409 });
};
