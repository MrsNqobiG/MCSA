import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cutsSoon } from '$lib/server/power-cuts';

/** X-10 (F248): the cuts of the next two days, all provinces, for anyone. The phone picks its own; nothing about him comes here. */
export const GET: RequestHandler = async () => {
  try { return json({ cuts: await cutsSoon() }, { headers: { 'cache-control': 'public, max-age=600' } }); } catch { return json({ error: 'store_down' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
};
