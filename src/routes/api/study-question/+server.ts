import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { answerQuestion } from '$lib/server/study-questions';

/** F395 (ST-26): his answer to one short research question, or his skip. */
const Body = z.object({ study: z.uuid(), q: z.number().int().min(0).max(2), day: z.string().regex(/^\d{4}-\d\d-\d\d$/), choice: z.number().int().min(0).max(5).nullable() });
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const p = Body.safeParse(await request.json().catch(() => null)); if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (await limited(`study-question:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const r = await answerQuestion(locals.session.accountId, p.data);
  return r === 'ok' ? json({ ok: true }) : json({ ok: false, reason: 'over' }, { status: 409 });
};
