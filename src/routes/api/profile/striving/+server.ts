import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { MOST, saveStriving, SEEN, strivingOf, STRIVINGS } from '$lib/server/striving';
import { limited } from '$lib/server/ratelimit';

/** N98 — his own picks (GET), and saving them (POST { picks, seen }). A pick that stays on the phone is refused, not dropped. */
const Body = z.object({ picks: z.array(z.enum(STRIVINGS as [string, ...string[]])).max(MOST), seen: z.enum(SEEN as [string, ...string[]]) });

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, ...(await strivingOf(locals.session.accountId)) }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`details:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  await saveStriving(locals.session.accountId, parsed.data);
  return json({ ok: true, ...(await strivingOf(locals.session.accountId)) });
};
