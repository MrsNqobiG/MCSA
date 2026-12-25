import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan as aMan, crewNo as no } from '$lib/server/crew-http';
import { myManPower, setManPower } from '$lib/server/man-power';

/** PF-03 — his own Man Power. Nobody else's is ever readable. */
export const GET: RequestHandler = async ({ locals }) => {
  if (locals.session && locals.session.role !== 'member') return json({ ok: true, membersOnly: true });
  const me = aMan(locals);
  if (me instanceof Response) return me;
  return json({ ok: true, manPower: await myManPower(me.id) }, { headers: { 'cache-control': 'no-store' } });
};
const To = z.union([z.strictObject({ on: z.literal(true) }), z.strictObject({ on: z.literal(false), keep: z.boolean() })]);
export const PATCH: RequestHandler = async ({ locals, request }) => {
  const me = aMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`man-power:${me.id}`, 30, 60 * 60 * 1000)) return no('rate_limited');
  const b = To.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  await setManPower(me.id, b.data);
  return json({ ok: true });
};
