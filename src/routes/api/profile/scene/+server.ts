import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { saveScene, SCENES } from '$lib/server/profile-details';
import { limited } from '$lib/server/ratelimit';

/** ON-13 — the backdrop behind his avatar (POST { scene }): one of the ten, his own only. */
const Body = z.object({ scene: z.enum(SCENES as [string, ...string[]]) });

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`scene:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  await saveScene(locals.session.accountId, parsed.data.scene);
  return json({ ok: true });
};
