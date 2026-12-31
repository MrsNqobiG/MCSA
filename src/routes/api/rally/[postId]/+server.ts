import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { rallyView, requestRally } from '$lib/server/rally';
import { limited } from '$lib/server/ratelimit';
import { leavingNo } from '$lib/server/leaving';

/** A12 — one opened rally (GET); ask for / withdraw a rally request on a post (POST { on }). */
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const view = await rallyView(locals.session.accountId, params.postId);
  if (!view) return json({ ok: false, reason: 'not_found' }, { status: 404 });
  return json({ ok: true, ...view });
};

export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`rally:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ on: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const leaving = parsed.data.on && (await leavingNo(locals.session.accountId)); // L834
  if (leaving) return leaving;
  const res = await requestRally(locals.session.accountId, params.postId, parsed.data.on);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : 400 });
};
