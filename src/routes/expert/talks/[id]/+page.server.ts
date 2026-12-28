import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { forSpeaker } from '$lib/server/talk-questions';

// plain page: the app's own code is not loaded here
export const csr = false;
/** PR-39, MD-28 (F387): the questions men sent ahead of his own talk, once a moderator let them through. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try { return { down: false, talk: await forSpeaker(me, params.id) }; } catch { return { down: true, talk: null }; }
};
