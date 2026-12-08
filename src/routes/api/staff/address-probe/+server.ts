import { json } from '@sveltejs/kit';
import { createHmac, randomBytes } from 'node:crypto';
import type { RequestHandler } from './$types';
import { isStaff } from '$lib/server/authz';
import { clientAddress } from '$lib/server/client-address';

/**
 * L930c: the first-deploy spoof check (docs/deploy/render-setup.md §5 step 3) without writing anything. An enrolled admin
 * asks "which limiter bucket does this request fall into?" and gets back only:
 *   - `known`: whether the server found a usable client address (false = the header is absent or not an IP);
 *   - `bucket`: a short keyed hash of that address. The key is random per process and never leaves it, so the value
 *     cannot be turned back into an address or compared across restarts.
 * Never the address, never a header. Writes nothing: no analytics event, no audit entry, no limiter count.
 * Staff only, MFA-enrolled admin only, server-side (UI hiding is never access control).
 */
const KEY = randomBytes(32);

export const GET: RequestHandler = async ({ locals, getClientAddress, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isStaff(locals.session, ['admin']) || !locals.session.mfaEnrolled) return json({ ok: false, reason: 'not_admin' }, { status: 403 });
  const a = clientAddress({ getClientAddress });
  const known = a !== 'unknown';
  return json({ ok: true, known, bucket: known ? createHmac('sha256', KEY).update(a).digest('hex').slice(0, 12) : null });
};
