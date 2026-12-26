import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { storeCheckin } from '$lib/server/checkin';
import { queuedByMismatch, NOT_YOURS } from '$lib/server/queued-by';

// queuedSeconds (G1): set only by the on-device queue — how long this check-in waited on the phone
// for signal. The bound is a sanity limit on the input (a year), not a clinical value.
// clientRef (L91 DG1): a one-time uuid from the phone, so a re-sent check-in lands once
const Body = z.object({ moodId: z.string().max(16), queuedSeconds: z.number().int().min(0).max(366 * 24 * 3600).optional(), clientRef: z.uuid().optional(), queuedBy: z.string().max(64).optional() });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (queuedByMismatch(parsed.data.queuedBy, locals.session.handle)) return json(NOT_YOURS, { status: 409 }); // L94
  // L806: a check-in that waited on the phone stays there on this answer, and goes later
  if (await limited(`checkin:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const res = await storeCheckin(locals.session.accountId, parsed.data.moodId, parsed.data.queuedSeconds, parsed.data.clientRef);
  return json(res, { status: res.ok ? 200 : res.reason === 'consent_required' ? 403 : 400 });
};
