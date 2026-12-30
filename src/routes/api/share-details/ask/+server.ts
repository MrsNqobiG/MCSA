import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { ASK, answerAsk } from '$lib/server/detail-asks';

/** F445 (ST-18): his no, or "something feels off", to a professional who asked. No limit: nothing may stand between him and a no. An allow goes through the sharing page, with its own yes. */
const Body = z.object({ id: z.uuid(), say: z.enum(['no', 'off']), words: z.string().max(ASK.maxWords * 2).optional() }).strict();
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const b = Body.safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await answerAsk(locals.session.accountId, b.data.id, b.data.say, b.data.words);
  return json(r, { status: r.ok ? 200 : 409 });
};
