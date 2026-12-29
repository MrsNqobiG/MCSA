import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { linkUps, suggestLinkUp } from '$lib/server/crew-linkups';
import { myCrews } from '$lib/server/crews';

/** N12 (F446) — his crews, and what is still to come in them. */
export const GET: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const [mine, all] = await Promise.all([myCrews(me.id), linkUps(me.id)]);
  return json({ ok: true, crews: mine.crews.map(({ id, name }) => ({ id, name })), linkups: all }, { headers: { 'cache-control': 'no-store' } });
};

const Body = z.strictObject({ crew: z.string().max(20), at: z.string().max(20), where: z.string().trim().min(4).max(120), note: z.string().trim().max(240), publicPlace: z.literal(true), clientRef: z.uuid().optional() });
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`post:${me.id}`, 30, 10 * 60 * 1000)) return no('rate_limited');
  const b = Body.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const r = await suggestLinkUp(me.id, b.data.crew, b.data);
  return r.ok ? json(r) : no(r.reason === 'bad_room' ? 'not_found' : r.reason);
};
