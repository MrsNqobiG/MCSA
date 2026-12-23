import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { recordReceipt } from '$lib/server/staff-push';
import { limited } from '$lib/server/ratelimit';

/**
 * SG4 — a staff phone says an alert was shown or opened. No session: the phone may be signed out when the alert comes. The
 * random token it was just sent is the proof. The answer is always the same, so a guess learns nothing.
 */
const Body = z.object({ t: z.uuid(), what: z.enum(['shown', 'opened']) });

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false }, { status: 400 });
  if (!(await limited(`beacon:alert:${getClientAddress()}`, 60, 10 * 60 * 1000))) await recordReceipt(p.data.t, p.data.what); // the address is for the limiter only, never stored
  return json({ ok: true });
};
