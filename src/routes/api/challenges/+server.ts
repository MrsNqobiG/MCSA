import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan as aMan, crewNo as no } from '$lib/server/crew-http';
import { challengeHome, leaderboard, sendChallenge } from '$lib/server/challenges';
import { leavingNo } from '$lib/server/leaving';

/** MJ-25, MJ-31 — what is on, who can take part, and the board. Never a score, and never a man on the board. */
export const GET: RequestHandler = async ({ locals, url }) => {
  if (locals.session && locals.session.role !== 'member') return json({ ok: true, membersOnly: true });
  const me = aMan(locals);
  if (me instanceof Response) return me;
  const body = url.searchParams.has('board') ? { board: await leaderboard() } : { home: await challengeHome(me.id) };
  return json({ ok: true, ...body }, { headers: { 'cache-control': 'no-store' } });
};
const Send = z.strictObject({ from: z.string().min(1).max(40), to: z.string().min(1).max(40), theme: z.string().min(1).max(20) });
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = aMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`challenge:${me.id}`, 30, 60 * 60 * 1000)) return no('rate_limited');
  const b = Send.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = await sendChallenge(me.id, b.data);
  return r.ok ? json(r) : no(r.reason);
};
