import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listVerifiedExperts } from '$lib/server/experts';
import { storeConfigured } from '$lib/server/db';

/**
 * A22 — verified experts as MEMBERS may see them: handle, profession, languages, how they work, the ways they offer, the outlined
 * badge. Never a name, never a registration number (E3's promise; tests/tier1/experts.test.ts).
 * Public read; cacheable for a minute.
 */
export const GET: RequestHandler = async () => {
  if (!storeConfigured('operational')) return json({ ok: true, experts: [], note: 'accounts store not configured' });
  const experts = await listVerifiedExperts();
  return json({ ok: true, experts }, { headers: { 'cache-control': 'public, max-age=60' } });
};
