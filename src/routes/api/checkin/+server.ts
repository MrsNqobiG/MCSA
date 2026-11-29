import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { storeCheckin } from '$lib/server/checkin';
import { queuedByMismatch, NOT_YOURS } from '$lib/server/queued-by';

// queuedSeconds (G1): set only by the on-device queue — how long this check-in waited on the phone
// for signal. The bound is a sanity limit on the input (a year), not a clinical value.
// clientRef (L91 DG1): a one-time uuid from the phone, so a re-sent check-in lands once
const Body = z.object({ moodId: z.string().max(16), queuedSeconds: z.number().int().min(0).max(366 * 24 * 3600).optional(), clientRef: z.uuid().optional(), queuedBy: z.string().max(64).optional() });

// L379 (operator, 29 Nov: "Yes, always carry it"): every answer carries the help link, a fault included (help is never
// gated; fail open). Guard: tests/unit/checkin-helpurl.test.ts.
const HELP = { helpUrl: '/help' } as const;
const answer = (body: Record<string, unknown>, status: number) => json({ ...body, ...HELP }, { status });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return answer({ ok: false, reason: 'signed_out' }, 401);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return answer({ ok: false }, 400);
  if (queuedByMismatch(parsed.data.queuedBy, locals.session.handle)) return answer(NOT_YOURS, 409); // L94
  try {
    const res = await storeCheckin(locals.session.accountId, parsed.data.moodId, parsed.data.queuedSeconds, parsed.data.clientRef);
    return answer(res, res.ok ? 200 : res.reason === 'consent_required' ? 403 : 400);
  } catch {
    // a store fault: say so honestly (the phone keeps the check-in and tries again), with the help link; never a bare 500
    return answer({ ok: false, reason: 'unavailable' }, 503);
  }
};
