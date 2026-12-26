import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { joinThem, mergeOffer, stayAsWeAre } from '$lib/server/crew-huddles';
import { leavingNo } from '$lib/server/leaving';

/** MJ-20 — a crew like his that he could move to, when his own is small. No offer is an ordinary answer. */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  return json({ ok: true, offer: await mergeOffer(me.id, params.id, url.searchParams.getAll('not').slice(0, 10)) }, { headers: { 'cache-control': 'no-store' } });
};
const Answer = z.union([z.strictObject({ stay: z.literal(true) }), z.strictObject({ to: z.string().max(20), agreed: z.literal(true) })]);
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Answer.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  if ('stay' in b.data) return (await stayAsWeAre(me.id, params.id)) ? json({ ok: true }) : no('not_found');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await joinThem(me.id, params.id, b.data.to);
  return r.ok ? json(r) : no(r.reason);
};
