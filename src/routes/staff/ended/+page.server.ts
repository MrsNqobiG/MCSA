import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { myRoleEnded } from '$lib/server/role-removal';

// plain page: the app's own code is not loaded here
export const csr = false;

/** MD-25 (F183). For the man whose role was taken away: he has no staff role now, so any signed-in man may open it and reads only his own. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) throw error(401, 'Sign in first.');
  try { return { down: false, ended: await myRoleEnded(locals.session.accountId) }; } catch { return { down: true, ended: [] }; }
};
