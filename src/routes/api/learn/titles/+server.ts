import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { learnTitles } from '$lib/server/learn-titles';

/** F254 (A16): public, the same for everybody, and it takes nothing from him. */
export const GET: RequestHandler = async () => {
  try { return json({ ok: true, list: await learnTitles() }, { headers: { 'cache-control': 'public, max-age=60' } }); } catch { return json({ ok: false, reason: 'unavailable' }, { status: 503 }); }
};
