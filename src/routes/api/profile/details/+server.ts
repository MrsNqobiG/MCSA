import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { detailsOf, LANGUAGES, PROVINCES, saveDetails } from '$lib/server/profile-details';
import { limited } from '$lib/server/ratelimit';

/** N14 — his province and languages (GET), and changing what other men see (POST { province, languages }). His own only. */
const Picks = z.object({ province: z.enum(PROVINCES as [string, ...string[]]).nullable(), languages: z.array(z.enum(LANGUAGES as [string, ...string[]])).max(LANGUAGES.length) });
const Body = Picks.extend({ was: Picks.optional() }); // F260: what the page showed before he changed it

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, ...(await detailsOf(locals.session.accountId)), choices: { provinces: PROVINCES, languages: LANGUAGES } }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`details:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const { was, ...picks } = parsed.data, r = await saveDetails(locals.session.accountId, picks, was);
  return r.ok ? json(r) : json({ ...r, reason: 'changed_elsewhere' }, { status: 409 });
};
