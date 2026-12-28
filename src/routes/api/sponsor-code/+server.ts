import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { crewMan, crewNo } from '$lib/server/crew-http';
import { enterCode, mySponsor, removeCode } from '$lib/server/sponsor-codes';
import { limited } from '$lib/server/ratelimit';

const headers = { 'cache-control': 'no-store' };
/** ST-20 (F65): his sponsor code. Members only. Help and crisis never pass through here. */
export const GET: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  return me instanceof Response ? me : json({ ok: true, mine: await mySponsor(me.id) }, { headers });
};
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`sponsor-code:${me.id}`, 8, 60 * 60 * 1000)) return crewNo('rate_limited'); // a code is not to be guessed
  const p = z.object({ code: z.string().trim().min(4).max(40), told: z.literal(2).optional() }).safeParse(await request.json().catch(() => null));
  if (!p.success) return crewNo('bad_request');
  const r = await enterCode(me.id, p.data.code, p.data.told ?? 1); // `told`: a page from before the huddle words does not send it
  return r.ok ? json({ ok: true, mine: r.mine }, { headers }) : crewNo(r.reason);
};
export const DELETE: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`sponsor-code-off:${me.id}`, 20, 60 * 60 * 1000)) return crewNo('rate_limited');
  await removeCode(me.id);
  return json({ ok: true, mine: null }, { headers }); // already gone is the same answer: it is off
};
