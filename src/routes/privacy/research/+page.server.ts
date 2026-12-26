import type { PageServerLoad } from './$types';
import { studiesFor } from '$lib/server/studies';

/** ST-10 (F270): the studies he can join, and the ones he is in. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const base = { did: url.searchParams.get('did') };
  if (!locals.session) return { ...base, signedIn: false, list: [] };
  try { return { ...base, signedIn: true, list: await studiesFor(locals.session.accountId) }; } catch { return { ...base, signedIn: true, list: null }; }
};
