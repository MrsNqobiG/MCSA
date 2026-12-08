import { json } from '@sveltejs/kit';
import { createHmac, hkdfSync } from 'node:crypto';
import { env } from '$lib/server/env';
import type { RequestHandler } from './$types';
import { isStaff } from '$lib/server/authz';
import { parseClientAddress } from '$lib/server/client-address';

/**
 * L930c: the first-deploy spoof check (docs/deploy/render-setup.md §5 step 3) without writing anything. An enrolled admin
 * asks "which limiter bucket does this request fall into?" and gets back only:
 *   - `known`: whether the server found a usable client address (false = the header is absent or not an IP);
 *   - `bucket`: a short keyed hash of that address. L930d: the key is derived from SESSION_SECRET (HKDF, a label of its
 *     own), so it is the same on every instance and after a restart, never leaves the server, and the value cannot be
 *     turned back into an address. L930e: read through env() (validated, at least 32 characters), lazily, once.
 * Never the address, never a header. Writes nothing: no store, no audit entry, no limiter count, and (L930d) it reads the
 * address without counting it, so probing never feeds the client_address_unknown detector.
 * Staff only, MFA-enrolled admin only, server-side (UI hiding is never access control).
 */
let key: Buffer | null = null;
const bucketKey = () => (key ??= Buffer.from(hkdfSync('sha256', env().SESSION_SECRET, 'mcsa-address-probe', 'bucket-v1', 32)));

export const GET: RequestHandler = async ({ locals, getClientAddress, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!isStaff(locals.session, ['admin']) || !locals.session.mfaEnrolled) return json({ ok: false, reason: 'not_admin' }, { status: 403 });
  const a = parseClientAddress({ getClientAddress });
  return json({ ok: true, known: a !== null, bucket: a !== null ? createHmac('sha256', bucketKey()).update(a).digest('hex').slice(0, 12) : null });
};
