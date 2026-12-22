import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { answerGoodbye } from '$lib/server/goodbye';
import { limited } from '$lib/server/ratelimit';

const Body = z.object({ ticket: z.string().min(20).max(64), words: z.string().trim().min(1).max(1000) }).strict();

/** F34 (N104): he has no session any more. The one-time ticket from his own deletion is what lets him answer, once. */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  if (await limited(`goodbye:${getClientAddress()}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 }); // the address is used for the limiter only
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  return (await answerGoodbye(parsed.data.ticket, parsed.data.words)) ? json({ ok: true }) : json({ ok: false, reason: 'used' }, { status: 409 });
};
