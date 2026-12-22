import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { askSecondLook, LOOK_NOTE_MAX } from '$lib/server/notices';
import { limited } from '$lib/server/ratelimit';

const Body = z.strictObject({ answers: z.array(z.string().max(80)).max(5), note: z.string().max(LOOK_NOTE_MAX).optional() });

/** MS-20 — "Ask for a second look": once per decision, answered by a moderator who did not make it. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`second-look:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await askSecondLook(locals.session.accountId, params.id, parsed.data);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : res.reason === 'bad_request' ? 400 : 409 });
};
