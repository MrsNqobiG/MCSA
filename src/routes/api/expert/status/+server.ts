import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { CREDENTIAL_KINDS, myStatus, submitForReview } from '$lib/server/experts';
import { agreementDue } from '$lib/server/pro-agreement';
import { limited } from '$lib/server/ratelimit';
import { isPendingExpert, isStaff } from '$lib/server/authz';

/** E3 — his own verification status (GET) and "Submit for review" (POST). His own account only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  const s = await myStatus(locals.session.accountId);
  return json({ ok: true, ...s });
};

export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  if (await limited(`expert-submit:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const now = await myStatus(locals.session.accountId); // N42: he signs last, just before a person reads his file; what is missing is said first
  if (now?.hasProfile && now.attached.length === CREDENTIAL_KINDS.length && (await agreementDue(locals.session.accountId))) return json({ ok: false, reason: 'agreement_first' }, { status: 409 });
  const res = await submitForReview(locals.session.accountId);
  return json(res, { status: res.ok ? 200 : 400 });
};
