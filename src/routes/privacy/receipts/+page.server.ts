import type { PageServerLoad } from './$types';
import { receipts } from '$lib/server/receipts';

/** F35 (N34): his own receipts; the session decides whose. Never cached. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false as const, list: [] };
  return { signedIn: true as const, list: await receipts(locals.session.accountId) };
};
