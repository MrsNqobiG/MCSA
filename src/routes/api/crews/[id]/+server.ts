import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { crewPage, setMine } from '$lib/server/crews';
import { huddle, mergeOffer } from '$lib/server/crew-huddles';
import { linkUps } from '$lib/server/crew-linkups';
import { hasConsent } from '$lib/server/identity';

/** N89 — the crew, for the men in it. */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const crew = await crewPage(me.id, params.id, url.searchParams.get('before'));
  if (!crew) return no('not_found');
  const [h, offer, ups] = await Promise.all([huddle(me.id, params.id), mergeOffer(me.id, params.id), linkUps(me.id, params.id)]);
  const up = ups.find((l) => !l.waiting) ?? null; // F446: the next one the crew can see
  const next = h && { state: h.state, startsAt: h.startsAt, opener: h.opener };
  // F131: the chat's own line may promise only what happens for THIS man: heavy words are pre-sorted only with his crisis consent (read, never changed here)
  const heavyRead = await hasConsent(me.id, 'crisis_features').catch(() => false);
  return json({ ok: true, crew: { ...crew, huddle: next, linkup: up && { startsAt: up.startsAt, where: up.where, coming: up.coming }, smallCrew: offer !== null, heavyRead } }, { headers: { 'cache-control': 'no-store' } });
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
