import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan as aMan, crewNo as no } from '$lib/server/crew-http';
import { acceptChallenge, challengePage, choosePart, hideChallenge } from '$lib/server/challenges';
import { leavingNo } from '$lib/server/leaving';

/** MJ-26 to MJ-30 — one challenge, from invite to result. */
export const GET: RequestHandler = async ({ locals, params }) => {
  if (locals.session && locals.session.role !== 'member') return json({ ok: true, membersOnly: true });
  const me = aMan(locals);
  if (me instanceof Response) return me;
  const c = await challengePage(me.id, params.id);
  return c ? json({ ok: true, challenge: c }, { headers: { 'cache-control': 'no-store' } }) : no('not_found');
};
const side = z.enum(['from', 'to']).nullable();
const Do = z.union([z.strictObject({ act: z.enum(['accept', 'hide']) }), z.strictObject({ play: side, cheer: side })]);
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = aMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`challenge-part:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Do.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  const leaving = ('act' in b.data ? b.data.act === 'accept' : b.data.play !== null || b.data.cheer !== null) && (await leavingNo(me.id)); // L834
  if (leaving) return leaving;
  const r = 'act' in b.data ? await (b.data.act === 'accept' ? acceptChallenge : hideChallenge)(me.id, params.id) : await choosePart(me.id, params.id, b.data);
  return r.ok ? json({ ok: true }) : no(r.reason);
};
