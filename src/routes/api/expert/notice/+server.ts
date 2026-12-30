import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { PRO_NOTICE, PRO_WORDING, noticeRead, readNotice } from '$lib/server/staff-notice';
import { limited } from '$lib/server/ratelimit';
import { isPendingExpert, isStaff } from '$lib/server/authz';

/** PR-01 (F232) — the notice for a professional who asks to join, and that he read it. His own only. */
const his = (locals: App.Locals) => isPendingExpert(locals.session) || isStaff(locals.session, ['expert']);
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!his(locals)) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  return json({ ok: true, notice: PRO_NOTICE, wording: PRO_WORDING, changed: (await noticeRead(locals.session.accountId, 'pro'))?.changed ?? [] }, { headers: { 'cache-control': 'no-store' } });
};
const Body = z.object({ wording: z.string().max(64) });
export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!his(locals)) return json({ ok: false, reason: 'not_expert' }, { status: 403 });
  if (await limited(`pro-notice:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  return (await readNotice(locals.session.accountId, p.data.wording, 'pro')) ? json({ ok: true }) : json({ ok: false, reason: 'words_changed' }, { status: 409 });
};
