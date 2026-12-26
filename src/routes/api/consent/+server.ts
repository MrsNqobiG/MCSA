import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { recordConsent, currentConsents, feelingsConsent } from '$lib/server/identity';
import { SWITCH_PURPOSES } from '$lib/server/consent-wording';
import { queuedByMismatch, NOT_YOURS } from '$lib/server/queued-by';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false }, { status: 401 });
  // L709: `feelings` carries his special-information consent's current state, the wording VERSION he agreed to and when,
  // so the privacy centre can show it and let him withdraw or give it again (s11(2)(b)). Counts/words are not here.
  return json({ ok: true, consents: await currentConsents(locals.session.accountId), feelings: await feelingsConsent(locals.session.accountId) });
};

// Grant or WITHDRAW (s11(2)(b)) a purpose. special_info_feelings may be withdrawn here too;
// the three A2 acknowledgements can be withdrawn but only re-granted on the A2 screen.
const Body = z.object({ purpose: z.enum([...SWITCH_PURPOSES, 'special_info_feelings']), granted: z.boolean(), queuedBy: z.string().max(64).optional(),
  // SG2: about the answer, never a reason to refuse it — a value we can't read is ignored, so no "no" is ever lost to one
  clientRef: z.uuid().optional().catch(undefined), queuedSeconds: z.number().int().min(0).optional().catch(undefined), wordingVersion: z.string().regex(/^[0-9a-f]{16}$/).optional().catch(undefined) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (queuedByMismatch(parsed.data.queuedBy, locals.session.handle)) return json(NOT_YOURS, { status: 409 }); // L94
  const { purpose, granted, clientRef, queuedSeconds, wordingVersion } = parsed.data;
  // L806: only a yes is counted. A no is never refused for being one too many
  if (granted && await limited(`consent-yes:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  await recordConsent(locals.session.accountId, purpose, granted, { clientRef, queuedSeconds, wordingVersion });
  return json({ ok: true, consents: await currentConsents(locals.session.accountId) });
};
