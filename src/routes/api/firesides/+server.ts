import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { discover, heldFiresides, myFiresides, ACCESSIBILITY_READY } from '$lib/server/firesides';
import { env } from '$lib/server/env';

// L407: the private Firesides he may see, and the ones he is in. Never a member count; never another man's list.
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const adult = env().AGE_POLICY === '18_PLUS'; // every account attests 18+ under 18_PLUS; no per-account age exists otherwise
  const firesides = discover({ adult, accessibilityReady: ACCESSIBILITY_READY, held: await heldFiresides() });
  return json({ ok: true, firesides, mine: await myFiresides(locals.session.accountId) }, { headers: { 'cache-control': 'no-store' } });
};
