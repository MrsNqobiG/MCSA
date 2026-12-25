import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import cfg from '../../../../config/walls.v0.json';
import { postWin, winsWall } from '$lib/server/walls';
import { wallShoutouts } from '$lib/server/shoutouts';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const bad = () => json({ ok: false, reason: 'bad_request' }, { status: 400 });
const fresh = { headers: { 'cache-control': 'no-store' } };
const Win = z.strictObject({
  body: z.string().trim().min(1).max(cfg.wins.maxLength), theme: z.enum(cfg.wins.themes as [string, ...string[]]),
  othersCanTry: z.boolean(), clientRef: z.string().uuid().optional()
});

/** N96 — a page of wins, newest first (?theme=, ?after=<cursor>); the first page brings the shoutouts men chose to show. */
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return signedOut();
  const me = locals.session.accountId, after = url.searchParams.get('after'), theme = url.searchParams.get('theme');
  const [wall, shoutouts] = await Promise.all([winsWall(me, { theme, after }), after || theme ? [] : wallShoutouts(me)]);
  return json({ ok: true, ...wall, shoutouts }, fresh);
};

/** MJ-17 — post a win. Published like any post: always, first; the answer never says anything about its words. */
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`post:${locals.session.accountId}`, 30, 10 * 60 * 1000)) return tooMany();
  const w = Win.safeParse(await request.json().catch(() => null));
  if (!w.success) return bad();
  const r = await postWin(locals.session.accountId, w.data);
  return r.ok ? json({ ok: true, postId: r.postId, helpUrl: '/help' }) : json(r, { status: 400 });
};
