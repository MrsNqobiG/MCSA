import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { mayEnter } from '$lib/server/staff-huddle';
import { isGrootman } from '$lib/server/grootman-rules';

/** GM-30 My support (F161). It opens while his role is paused too: that is when he may need it most. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/support');
  setHeaders({ 'cache-control': 'no-store' });
  const [his, huddle] = await Promise.all([isGrootman(locals.session.accountId), mayEnter(locals.session, 'grootmen')]);
  return { his, huddle };
};
