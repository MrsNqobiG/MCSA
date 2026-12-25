import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { saveProfile } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';
import { noticeDue } from '$lib/server/staff-notice';
import { isPendingExpert, isStaff } from '$lib/server/authz';

/** E1 — his practice details. His own account only (an expert, pending or verified); the registration number is encrypted at rest. */
const Body = z.object({
  profession: z.string().min(1).max(40),
  years: z.string().min(1).max(10),
  registration: z.string().max(60).default(''),
  languages: z.array(z.string().min(1).max(20)).max(10).default([])
});

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  if (await limited(`expert-profile:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (await noticeDue(locals.session.accountId)) return json({ ok: false, reason: 'notice_first' }, { status: 409 }); // PR-01: he reads what is written down first
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await saveProfile(locals.session.accountId, parsed.data);
  return json(res, { status: res.ok ? 200 : 400 });
};
