import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { setComingTo, takeOff } from '$lib/server/crew-linkups';

/** N12 (F446) — "I'm coming", his own private mark. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = z.strictObject({ coming: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  return (await setComingTo(me.id, params.id, b.data.coming)) ? json({ ok: true, coming: b.data.coming }) : no('linkup_gone');
};
/** The man who suggested it takes it off. */
export const DELETE: RequestHandler = async ({ locals, params }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  return (await takeOff(me.id, params.id)) ? json({ ok: true }) : no('linkup_gone');
};
