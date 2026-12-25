import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { publicFace } from '$lib/server/progress';

/** F3: his profile as another man sees it (PF-01). His own only. */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, public: await publicFace(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
