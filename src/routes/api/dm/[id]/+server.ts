import { DM_CARD, knownCard, proOf } from '$lib/share-card.js';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { messages, removeThread, send } from '$lib/server/dm';
import { publicPro } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';

/** A20 — one thread's messages (GET, participant only) and a new message (POST { body }); out of his own inbox (DELETE, MS-25). */
export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const t = await messages(locals.session.accountId, params.id, url.searchParams.get('before'));
  if (!t) return json({ ok: false, reason: 'not_found' }, { status: 404 });
  return json({ ok: true, me: locals.session.handle, ...t });
};

export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-send:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ body: z.string().min(1).max(2000), clientRef: z.string().uuid().optional(), card: z.string().regex(DM_CARD).optional(), as: z.string().max(24).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  // F20: a message that waited on the phone goes only as the man who wrote it
  if (parsed.data.as !== undefined && parsed.data.as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const card = parsed.data.card, pro = proOf(card);
  // F386: only one whom men can book today; he may have stopped while it waited on a phone
  if (pro && !(await publicPro(pro))) return json({ ok: false, reason: 'pro_gone' }, { status: 409 });
  const res = await send(locals.session.accountId, params.id, parsed.data.body, parsed.data.clientRef ?? null, pro || card === 'sticker' || knownCard(card) ? card! : null);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : res.reason === 'rate_limited' ? 429 : 400 });
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-remove:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  return (await removeThread(locals.session.accountId, params.id)) ? json({ ok: true }) : json({ ok: false, reason: 'not_found' }, { status: 404 });
};
