import type { PageServerLoad } from './$types';
import { helpedBy } from '$lib/server/study-findings';

/** ST-14 (F272): the studies he is in, and what each one found. Only his own, and nobody is told that he read it. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); if (!locals.session) return { signedIn: false, list: [] };
  try { return { signedIn: true, list: await helpedBy(locals.session.accountId) }; } catch { return { signedIn: true, list: null }; }
};
