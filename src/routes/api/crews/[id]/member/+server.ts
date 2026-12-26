import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { askToMove, joinCrew, leaveCrew } from '$lib/server/crews';
import { leavingNo } from '$lib/server/leaving';

/** MJ-19 — join, only with his yes to the charter. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-join:${me.id}`, 20, 60 * 60 * 1000)) return no('rate_limited');
  if (!z.strictObject({ agreed: z.literal(true) }).safeParse(await request.json().catch(() => null)).success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await joinCrew(me.id, params.id);
  return r.ok ? json(r) : no(r.reason);
};
/** MJ-21 — leave. Never limited: leaving is as easy as joining. */
export const DELETE: RequestHandler = async ({ locals, params }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  return (await leaveCrew(me.id, params.id)) ? json({ ok: true }) : no('not_found');
};
/** MJ-21 — ask to be moved, or take that back. */
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = z.strictObject({ move: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  return (await askToMove(me.id, params.id, b.data.move)) ? json({ ok: true }) : no('not_found');
};
