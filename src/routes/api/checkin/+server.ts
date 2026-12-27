import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { storeCheckin } from '$lib/server/checkin';
import { queuedByMismatch, NOT_YOURS } from '$lib/server/queued-by';

// queuedSeconds (G1): set only by the on-device queue — how long this check-in waited on the phone
// for signal. The bound is a sanity limit on the input (a year), not a clinical value:
// nonsense from a clock that jumped is not used (the phone may say so itself: ageUnknown), and never costs him the check-in.
// clientRef (L91 DG1): a one-time uuid from the phone, so a re-sent check-in lands once
const Body = z.object({ moodId: z.string().max(16), queuedSeconds: z.number().int().min(0).max(366 * 24 * 3600).optional().catch(-1), ageUnknown: z.boolean().optional().catch(undefined), clientRef: z.uuid().optional(), queuedBy: z.string().max(64).optional() });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (queuedByMismatch(parsed.data.queuedBy, locals.session.handle)) return json(NOT_YOURS, { status: 409 }); // L94
  const { queuedSeconds, ageUnknown } = parsed.data;
  const waited = ageUnknown || queuedSeconds === -1 ? 'unknown' : queuedSeconds; // it did wait: only for how long is not known
  const res = await storeCheckin(locals.session.accountId, parsed.data.moodId, waited, parsed.data.clientRef);
  return json(res, { status: res.ok ? 200 : res.reason === 'consent_required' ? 403 : 400 });
};
