import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { deletionPlanned } from '$lib/server/rights';
import { answerGoodbye } from '$lib/server/goodbye';
import { limited } from '$lib/server/ratelimit';

const ticket = z.string().min(20).max(64);
const Body = z.union([z.object({ ticket, words: z.string().trim().min(1).max(1000) }).strict(), z.object({ ticket, look: z.literal(true) }).strict()]);

/** F34 (N104): he has no session any more. The one-time ticket from his own deletion is what lets him answer, once. */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  // F36 (ST-23): his phone lost the reply and asks if the deletion was recorded. A made-up code learns nothing. Its own, wider limit:
  // many men can share one address on mobile data
  if ('look' in parsed.data) {
    if (await limited(`goodbye-look:${getClientAddress()}`, 300, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
    return json({ ok: true, known: await deletionPlanned(parsed.data.ticket) });
  }
  if (await limited(`goodbye:${getClientAddress()}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 }); // the address is used for the limiter only
  return (await answerGoodbye(parsed.data.ticket, parsed.data.words)) ? json({ ok: true }) : json({ ok: false, reason: 'used' }, { status: 409 });
};
