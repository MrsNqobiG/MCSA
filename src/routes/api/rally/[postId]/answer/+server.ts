import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { answerRally } from '$lib/server/rally';
import { limited } from '$lib/server/ratelimit';
import { leavingNo } from '$lib/server/leaving';

/** MJ-16: the author's yes or not now. His answer is never shown to the man who asked. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`rally:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.strictObject({ yes: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const leaving = parsed.data.yes && (await leavingNo(locals.session.accountId)); // L834
  if (leaving) return leaving;
  const res = await answerRally(locals.session.accountId, params.postId, parsed.data.yes);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : 409 });
};
