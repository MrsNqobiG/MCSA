import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { receipts } from '$lib/server/receipts';

/** F35 (ST-19): one of his own. The number is his own count, so another man's receipt has no address here. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false as const, receipt: null };
  const receipt = (await receipts(locals.session.accountId)).find((r) => String(r.n) === params.n);
  if (!receipt) throw error(404, 'We can\'t find that receipt.');
  return { signedIn: true as const, receipt };
};
