import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { askWeekly } from '$lib/server/weekly-ask';

/** F435 (BM-09): he asks his grootman to check in every week, or brings the number of ticked days up to date. Nothing else about the Plan is taken. */
const Body = z.strictObject({ ref: z.uuid(), started: z.iso.date(), days: z.int().min(0).max(20000), first: z.boolean() });
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId;
  if (await limited(`weekly-ask:${me}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'invalid' }, { status: 400 });
  const r = await askWeekly(me, p.data);
  return r === 'ok' ? json({ ok: true }) : json({ ok: false, reason: r }, { status: 409 });
};
