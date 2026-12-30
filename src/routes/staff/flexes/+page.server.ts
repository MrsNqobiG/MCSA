import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { boardFor } from '$lib/server/flexes';

// plain page: the app's own code is not loaded here
export const csr = false;

/** X-41 (F439) for moderators. Not joined: there is no such screen, only the choice. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['moderator'], 'moderator role');
  let board; try { board = await boardFor(me.accountId, 'moderator'); } catch { return { down: true, board: null }; }
  if (!board) throw redirect(303, '/staff/choices');
  return { down: false, board };
};
