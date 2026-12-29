import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { boardFor } from '$lib/server/flexes';
import { pausedNow } from '$lib/server/grootman-pause';

/** X-41 (F439) for grootmen, on a page of their own: no grootman route reaches a staff page. Not joined: there is no such screen, only the choice. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/flexes');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId;
  let board, paused; try { [board, paused] = await Promise.all([boardFor(me, 'grootman'), pausedNow(me)]); } catch { return { down: true, board: null }; }
  if (paused) throw redirect(303, '/grootman'); // GM-33: his whole role
  if (!board) throw redirect(303, '/grootman/choices');
  return { down: false, board };
};
