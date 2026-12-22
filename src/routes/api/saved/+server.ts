import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { listSaved, setSaved } from '$lib/server/saved';
import { limited } from '$lib/server/ratelimit';

// U9 — A17 Saved: his own list (GET) and one post in or out of it (POST). Signed in only; only ever his own rows.
const Body = z.object({ postId: z.string().max(64), on: z.boolean() });

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, posts: await listSaved(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`saved:${locals.session.accountId}`, 120, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await setSaved(locals.session.accountId, parsed.data.postId, parsed.data.on);
  return json(res, { status: res.ok ? 200 : 404 });
};
