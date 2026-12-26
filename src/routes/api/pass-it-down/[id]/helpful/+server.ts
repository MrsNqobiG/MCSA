import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { markHelpful } from '$lib/server/walls';
import { limited } from '$lib/server/ratelimit';
import { leavingNo } from '$lib/server/leaving';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const bad = () => json({ ok: false, reason: 'bad_request' }, { status: 400 });
const Mark = z.strictObject({ on: z.boolean() });

/** The man who asked says an answer helped him, or takes that back. Anyone else is told "not found". */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`helpful:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return tooMany();
  const m = Mark.safeParse(await request.json().catch(() => null));
  if (!m.success) return bad();
  const leaving = m.data.on && (await leavingNo(locals.session.accountId)); // L834
  if (leaving) return leaving;
  const r = await markHelpful(locals.session.accountId, params.id, m.data.on);
  return json(r, { status: r.ok ? 200 : 404 });
};
