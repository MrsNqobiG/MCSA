import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { openAsks, sayYes } from '$lib/server/avatar-vote';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
/** ON-22 (F199) — the men who ask for a new look, for anyone signed in who may see them. */
export const GET: RequestHandler = async ({ locals, url }) =>
  locals.session ? json({ ok: true, ...(await openAsks(locals.session.accountId, url.searchParams.get('after') ?? undefined)) }, { headers: { 'cache-control': 'no-store' } }) : signedOut();

const Yes = z.strictObject({ ask: z.string().uuid() });
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`avatar-yes:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const p = Yes.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await sayYes(locals.session.accountId, p.data.ask);
  return json(r, { status: r.ok ? 200 : r.reason === 'forbidden' ? 403 : 404 });
};
