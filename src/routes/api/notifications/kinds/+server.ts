import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { KINDS, kindsOff, setKind } from '$lib/server/notification-kinds';
import { limited } from '$lib/server/ratelimit';

/** N32 — which kinds he switched off (GET), and one switch at a time (POST { kind, on }). */
const Body = z.strictObject({ kind: z.enum(KINDS as [string, ...string[]]), on: z.boolean() });
const no = (reason: string, status: number) => json({ ok: false, reason }, { status });

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return no('signed_out', 401);
  return json({ ok: true, off: await kindsOff(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return no('signed_out', 401);
  if (await limited(`notice-kinds:${locals.session.accountId}`, 120, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const b = Body.safeParse(await request.json().catch(() => null));
  if (!b.success) return no('bad_request', 400);
  await setKind(locals.session.accountId, b.data.kind, b.data.on);
  return json({ ok: true, on: b.data.on });
};
