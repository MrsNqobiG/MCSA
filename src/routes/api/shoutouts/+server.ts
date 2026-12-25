import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import cfg from '../../../../config/walls.v0.json';
import { myShoutouts, sendShoutout, sentShoutouts, whoCanIThank } from '$lib/server/shoutouts';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const bad = () => json({ ok: false, reason: 'bad_request' }, { status: 400 });
const fresh = { headers: { 'cache-control': 'no-store' } };
const Shoutout = z.strictObject({
  to: z.string().trim().min(3).max(24), line: z.string().trim().min(1).max(cfg.shoutouts.maxLength),
  reason: z.enum(cfg.shoutouts.reasons as [string, ...string[]]).nullable().optional(), clientRef: z.uuid().optional()
});

/** N103 — the shoutouts he got and the ones he sent; and whom he may send one to (N102). */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return signedOut();
  const me = locals.session.accountId;
  const [received, sent, people] = await Promise.all([myShoutouts(me), sentShoutouts(me), whoCanIThank(me)]);
  return json({ ok: true, received, sent, ...people }, fresh);
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`shoutout:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return tooMany();
  const s = Shoutout.safeParse(await request.json().catch(() => null));
  if (!s.success) return bad();
  const r = await sendShoutout(locals.session, s.data);
  return json(r, { status: r.ok ? 200 : r.reason === 'empty' ? 400 : 409 });
};
