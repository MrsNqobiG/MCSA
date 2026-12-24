import { redirect } from '@sveltejs/kit';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import type { PageServerLoad } from './$types';

/** PR-20 (G61): a demo, but still a professional's page. The server decides who opens it; no man's data is read. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  requireStaff(locals, ['expert'], 'verified expert role');
};
