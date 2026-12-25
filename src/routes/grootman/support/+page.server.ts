import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isGrootman } from '$lib/server/grootman-rules';

/** GM-30 My support (F161). It opens while his role is paused too: that is when he may need it most. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/support');
  setHeaders({ 'cache-control': 'no-store' });
  return { his: await isGrootman(locals.session.accountId) };
};
