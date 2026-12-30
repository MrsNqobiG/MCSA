import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { isCrewId, sayInCrew } from '$lib/server/crews';
import { CARD } from '$lib/share-card.js';

/** N89 — a message to his crew: a post in its members-only room, so the safety check runs on it like any other. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`post:${me.id}`, 30, 10 * 60 * 1000)) return no('rate_limited');
  const b = z.strictObject({ body: z.string().trim().min(1).max(1000), clientRef: z.uuid().optional(), card: z.string().regex(CARD).optional() }).safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  if (!isCrewId(params.id)) return no('not_found');
  const r = await sayInCrew(me.id, params.id, b.data.body, b.data.clientRef, b.data.card);
  return r.ok ? json({ ok: true, postId: r.postId, helpUrl: '/help' }) : no(r.reason === 'bad_room' ? 'not_found' : r.reason);
};
