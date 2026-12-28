import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isGrootman } from '$lib/server/grootman-rules';

/** X-37 (F404) for grootmen. Links only: nothing is asked and nothing is written down. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/comfort');
  setHeaders({ 'cache-control': 'no-store' });
  try { return { his: await isGrootman(locals.session.accountId), down: false }; } catch { return { his: false, down: true }; }
};
