import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { missedYou } from '$lib/server/crews';
import { leavingNo } from '$lib/server/leaving';

/** N89 — "Missed you", once a week per man. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-nudge:${me.id}`, 20, 60 * 60 * 1000)) return no('rate_limited');
  const b = z.strictObject({ handle: z.string().min(3).max(24) }).safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await missedYou(me.id, params.id, b.data.handle);
  return r.ok ? json(r) : no(r.reason);
};
