import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { leavingNo } from '$lib/server/leaving';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { cantOpen, closeHuddle, here, huddle } from '$lib/server/crew-huddles';

/** N90 — this week's huddle, for the men in the crew. */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const h = await huddle(me.id, params.id);
  return h ? json({ ok: true, huddle: h }, { headers: { 'cache-control': 'no-store' } }) : no('not_found');
};
const Act = z.strictObject({ act: z.enum(['here', 'cant_open', 'close']) });
export const POST: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Act.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request');
  if (b.data.act === 'here') { const stop = await leavingNo(me.id); if (stop) return stop; const r = await here(me.id, params.id); return r ? json({ ok: true, ...r }) : no('not_live'); }
  return (await (b.data.act === 'close' ? closeHuddle : cantOpen)(me.id, params.id)) ? json({ ok: true }) : no('not_yours');
};
