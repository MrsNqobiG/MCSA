import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { matchCrew, stopWaiting } from '$lib/server/crews';
import { leavingNo } from '$lib/server/leaving';

const Picks = z.strictObject({ theme: z.string().min(1).max(60), language: z.string().min(1).max(60), time: z.string().min(1).max(60), province: z.string().min(1).max(60).nullable() });

/** N87 — match on his picks alone; no crew fits → the wait list. */
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-match:${me.id}`, 30, 60 * 60 * 1000)) return no('rate_limited');
  const b = Picks.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await matchCrew(me.id, b.data);
  return r.ok ? json(r) : no(r.reason);
};
export const DELETE: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  await stopWaiting(me.id);
  return json({ ok: true });
};
