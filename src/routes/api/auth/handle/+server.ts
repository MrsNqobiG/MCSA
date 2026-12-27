import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { getPool, storeConfigured } from '$lib/server/db';
import { limited } from '$lib/server/ratelimit';
import { canonicalHandle } from '$lib/server/handle';

const Body = z.object({ handle: z.string().max(40) });

/**
 * L1107 (N2, "live availability"). Sign-up already says when a handle is taken, so this gives nothing new away; it is
 * counted all the same. A POST, so the name he is trying never stands in an address or an access log. "null" means we
 * don't know: the phone then says nothing, and he can still join. Free now is not a promise: sign-up decides.
 */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const canon = parsed.success ? canonicalHandle(parsed.data.handle) : null;
  if (!canon) return json({ free: null }, { status: 400 });
  // generous for the same reason as sign-up: many men share one address on a mobile network
  if (!storeConfigured('operational') || await limited(`handle:${getClientAddress()}`, 240, 60 * 60 * 1000)) return json({ free: null });
  const r = await getPool('operational').query('SELECT 1 FROM operational.accounts WHERE lower(handle) = $1', [canon]);
  return json({ free: !r.rowCount });
};
