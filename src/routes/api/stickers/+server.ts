import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { recentStickers } from '$lib/server/stickers';

/** L608 (W7): his recently used stickers, for A6's "Recently used" row. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, recent: await recentStickers(locals.session.accountId) });
};
