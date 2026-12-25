import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ask, myAsk, takeBack } from '$lib/server/avatar-vote';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const busy = (id: string) => limited(`avatar-ask:${id}`, 20, 10 * 60 * 1000);
/** ON-21, ON-23 (F199) — how his own ask stands. Never who said yes, nor how many. */
export const GET: RequestHandler = async ({ locals }) => locals.session ? json({ ok: true, mine: await myAsk(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } }) : signedOut();
export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.session) return signedOut();
  if (await busy(locals.session.accountId)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const r = await ask(locals.session.accountId);
  return json(r, { status: r.ok ? 200 : r.reason === 'already' ? 409 : 403 });
};
export const DELETE: RequestHandler = async ({ locals }) => {
  if (!locals.session) return signedOut();
  if (await busy(locals.session.accountId)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const r = await takeBack(locals.session.accountId);
  return json(r, { status: r.ok ? 200 : 404 });
};
