import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { sendSticker } from '$lib/server/stickers';

/** L608 (W7, A6): send a sticker on a post. The server decides who may (never experts) and what a room allows. */
const Body = z.object({ category: z.string().min(1).max(40), number: z.number().int().min(1).max(8) });

export const POST: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_sticker' }, { status: 400 });
  const r = await sendSticker({ accountId: locals.session.accountId, role: locals.session.role }, params.id ?? '', parsed.data.category, parsed.data.number);
  if (r.ok) return json(r);
  return json(r, { status: r.reason === 'experts_never' ? 403 : r.reason === 'not_found' ? 404 : 400 });
};
