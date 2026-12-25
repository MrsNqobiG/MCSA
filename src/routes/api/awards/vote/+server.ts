import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { crewMan, crewNo } from '$lib/server/crew-http';
import { awardsNow, castVote, takeBackVote } from '$lib/server/course-votes';
import { limited } from '$lib/server/ratelimit';

const headers = { 'cache-control': 'no-store' };
/** BM-27, BM-28 (F55): the course awards as they stand for him. Members only. Never a count. */
export const GET: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  return me instanceof Response ? me : json({ ok: true, now: await awardsNow(me.id) }, { headers });
};
const Vote = z.object({ periodId: z.uuid(), courseId: z.string().min(1).max(80) });
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`award-vote:${me.id}`, 20, 10 * 60 * 1000)) return crewNo('rate_limited');
  const p = Vote.safeParse(await request.json().catch(() => null));
  if (!p.success) return crewNo('bad_request');
  const r = await castVote(me.id, p.data.periodId, p.data.courseId);
  return r.ok ? json({ ok: true }, { headers }) : crewNo(r.reason);
};
/** F154: his vote back, until the close. */
export const DELETE: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const p = z.object({ periodId: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!p.success) return crewNo('bad_request');
  const r = await takeBackVote(me.id, p.data.periodId);
  return r.ok ? json({ ok: true }, { headers }) : crewNo(r.reason);
};
