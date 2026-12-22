import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { crewPage, setMine } from '$lib/server/crews';

/** N89 — the crew, for the men in it. */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const crew = await crewPage(me.id, params.id, url.searchParams.get('before'));
  return crew ? json({ ok: true, crew }, { headers: { 'cache-control': 'no-store' } }) : no('not_found');
};
const Mine = z.strictObject({ hideRow: z.boolean().optional(), muteNudges: z.boolean().optional(), suggestionDone: z.literal(true).optional() });
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  if (await limited(`crew-mine:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  const b = Mine.safeParse(await request.json().catch(() => null));
  if (!b.success || !Object.keys(b.data).length) return no('bad_request');
  return (await setMine(me.id, params.id, b.data)) ? json({ ok: true }) : no('not_found');
};
