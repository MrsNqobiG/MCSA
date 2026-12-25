import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { mySessions, signOutOthers } from '$lib/server/my-sessions';
import { limited } from '$lib/server/ratelimit';

/** F41 (N39). The session decides whose; the list never carries a session's key. */
const NONE = { status: 401 };
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, NONE);
  return json({ ok: true, sessions: await mySessions(locals.session.accountId, locals.session.id) }, { headers: { 'cache-control': 'no-store' } });
};
export const DELETE: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, NONE);
  if (await limited(`signout-others:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  return json({ ok: true, ended: await signOutOthers(locals.session.accountId, locals.session.id) });
};
