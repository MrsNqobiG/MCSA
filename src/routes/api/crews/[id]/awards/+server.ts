import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { awards, awardsSwitch, suggestAwards } from '$lib/server/crew-huddles';
import { leavingNo } from '$lib/server/leaving';

/** MJ-34, MJ-35 — this month's awards and his own suggestions. Never who suggested what, never a count. */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const a = await awards(me.id, params.id);
  return a ? json({ ok: true, awards: a }, { headers: { 'cache-control': 'no-store' } }) : no('not_found');
};
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = z.strictObject({ on: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  return (await awardsSwitch(me.id, params.id, b.data.on)) ? json({ ok: true }) : no('not_found');
};
const Picks = z.strictObject({ picks: z.array(z.strictObject({ handle: z.string().min(1).max(40), name: z.string().min(1).max(120) })).max(8) });
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Picks.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await suggestAwards(me.id, params.id, b.data.picks);
  return r.ok ? json(r) : no(r.reason);
};
