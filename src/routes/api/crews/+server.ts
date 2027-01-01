import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { myCrews, requestCrew } from '$lib/server/crews';
import { leavingNo } from '$lib/server/leaving';

const Ask = z.strictObject({ name: z.string().min(1).max(60), theme: z.string().min(1).max(60), language: z.string().min(1).max(60), time: z.string().min(1).max(60), province: z.string().min(1).max(60).nullable(), extraLine: z.string().max(200).optional(), agreed: z.literal(true) });

/** N86 — his crews, what he asked for, and whether he is on the wait list. */
export const GET: RequestHandler = async ({ locals }) => {
  if (locals.session && locals.session.role !== 'member') return json({ ok: true, membersOnly: true, crews: [], requests: [], waiting: null }, { headers: { 'cache-control': 'no-store' } });
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  return json({ ok: true, ...(await myCrews(me.id)) }, { headers: { 'cache-control': 'no-store' } });
};

/** N88 — ask for a new crew; a moderator must agree to hold it. */
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-ask:${me.id}`, 10, 60 * 60 * 1000)) return no('rate_limited');
  const b = Ask.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await requestCrew(me.id, b.data); // only with his yes to the charter
  return r.ok ? json(r) : no(r.reason);
};
