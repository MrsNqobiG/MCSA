import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { workNow } from '$lib/server/planned-work';

/** N84 (F444): the work men may know about, for anyone, signed in or not. */
export const GET: RequestHandler = async () => {
  try { const w = await workNow(); return json({ work: w && { what: w.what, from: w.from, to: w.to, state: w.state } }, { headers: { 'cache-control': 'public, max-age=120' } }); } catch { return json({ error: 'store_down' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
};
