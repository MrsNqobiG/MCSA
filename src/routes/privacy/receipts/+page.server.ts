import { notKnown } from '$lib/server/authz';
import type { PageServerLoad } from './$types';
import { receipts } from '$lib/server/receipts';

/** F35 (N34): his own receipts; the session decides whose. Never cached. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (notKnown(locals)) return { state: 'failed' as const, list: [] };
  if (!locals.session) return { state: 'signed_out' as const, list: [] };
  const list = await receipts(locals.session.accountId).catch(() => null);
  return list ? { state: 'ok' as const, list } : { state: 'failed' as const, list: [] };
};
