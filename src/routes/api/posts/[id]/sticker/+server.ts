import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { sendSticker, takeSticker } from '$lib/server/stickers';

/** L608 (W7, A6): send a sticker on a post. The server decides who may (never experts) and what a room allows. */
const Body = z.object({ category: z.string().min(1).max(40), number: z.number().int().min(1).max(8) });

export const POST: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  // L624 (security review, 11 Nov; CLAUDE.md §4): every write route is rate-limited
  if (await limited(`sticker:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_sticker' }, { status: 400 });
  const r = await sendSticker({ accountId: locals.session.accountId, role: locals.session.role }, params.id ?? '', parsed.data.category, parsed.data.number);
  if (r.ok) return json(r);
  return json(r, { status: r.reason === 'experts_never' ? 403 : r.reason === 'not_found' ? 404 : 400 });
};

/** F443: he takes it back. */
export const DELETE: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`sticker:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  await takeSticker(locals.session.accountId, params.id ?? '');
  return json({ ok: true });
};
