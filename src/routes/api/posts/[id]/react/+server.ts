import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { setReaction } from '$lib/server/reactions';
import { limited } from '$lib/server/ratelimit';
import { leavingNo } from '$lib/server/leaving';

const Body = z.object({ kind: z.enum(['respect', 'solidarity']), on: z.boolean() });

export const POST: RequestHandler = async ({ request, locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`react:${locals.session.accountId}`, 120, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const leaving = parsed.data.on && (await leavingNo(locals.session.accountId)); // L834
  if (leaving) return leaving;
  const res = await setReaction(locals.session.accountId, params.id, parsed.data.kind, parsed.data.on);
  return json(res, { status: res.ok ? 200 : 404 });
};
