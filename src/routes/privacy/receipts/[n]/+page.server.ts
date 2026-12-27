import { error } from '@sveltejs/kit';
import { notKnown } from '$lib/server/authz';
import type { PageServerLoad } from './$types';
import { receipts } from '$lib/server/receipts';

/** F35 (ST-19): one of his own. The number is his own count, so another man's receipt has no address here. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (notKnown(locals)) return { state: 'failed' as const, receipt: null };
  if (!locals.session) return { state: 'signed_out' as const, receipt: null };
  const all = await receipts(locals.session.accountId).catch(() => null);
  if (!all) return { state: 'failed' as const, receipt: null };
  const receipt = all.find((r) => String(r.n) === params.n);
  if (!receipt) throw error(404, 'We can\'t find that receipt.');
  return { state: 'ok' as const, receipt };
};
