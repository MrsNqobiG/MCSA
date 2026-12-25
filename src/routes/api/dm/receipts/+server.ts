import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { receiptsOn, setReceipts } from '$lib/server/dm';
import { limited } from '$lib/server/ratelimit';

/** MS-09 — his read-receipts switch (GET), and a change to it (PATCH { on }). */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, me: locals.session.handle, on: await receiptsOn(locals.session.accountId) });
};

export const PATCH: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-receipts:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ on: z.boolean(), as: z.string().max(24).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (parsed.data.as !== undefined && parsed.data.as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 }); // F20: a change that waited on the phone
  await setReceipts(locals.session.accountId, parsed.data.on);
  return json({ ok: true, on: parsed.data.on });
};
