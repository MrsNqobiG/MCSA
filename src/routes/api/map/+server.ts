import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { mapSetting, mapToday, myDay, setMap } from '$lib/server/majita-map';
import { SA_PROVINCES } from '$lib/brotherhood-map.js';
import cfg from '../../../../config/majita-map.v0.json';

/** The Majita map (A13) and his setting for it: rounded numbers only, never a true count, never another man. */
const Body = z.strictObject({ on: z.boolean(), province: z.enum(SA_PROVINCES as [string, ...string[]]).nullable().optional() });

export const GET: RequestHandler = async ({ locals, setHeaders }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  setHeaders({ 'cache-control': 'no-store' });
  const id = locals.session.accountId;
  const [mine, day, map] = await Promise.all([mapSetting(id), myDay(id), mapToday()]);
  return json({ ok: true, ...mine, ...day, national: map.nationalShownCount, provinces: map.provinces.map((p) => ({ province: p.province, count: p.shownCount })), words: cfg.consent.wording, yes: cfg.consent.yes });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  // a no is never refused for being one too many
  if (parsed.data.on && await limited(`map:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited' }, { status: 429 });
  return json({ ok: true, ...await setMap(locals.session.accountId, parsed.data) });
};
