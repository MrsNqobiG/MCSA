import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { setGoal, tickGoal } from '$lib/server/crews';
import { leavingNo } from '$lib/server/leaving';

const Body = z.union([z.strictObject({ goal: z.string().min(1).max(120) }), z.strictObject({ done: z.boolean() })]);
/** MJ-33 — pick this week's goal, or tick his own "done". */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Body.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = !('done' in b.data && !b.data.done) && (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = 'goal' in b.data ? await setGoal(me.id, params.id, b.data.goal) : await tickGoal(me.id, params.id, b.data.done);
  return r.ok ? json(r) : no(r.reason);
};
