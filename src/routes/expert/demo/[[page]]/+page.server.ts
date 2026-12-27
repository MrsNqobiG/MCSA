import { redirect } from '@sveltejs/kit';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { openDemo } from '$lib/server/demo-pages';
import cfg from '../../../../../config/expert-demo.v0.json';
import type { PageServerLoad } from './$types';

/** G62: professional demos, for a verified professional only. */
export const load: PageServerLoad = ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  requireStaff(locals, ['expert'], 'verified expert role');
  return openDemo(cfg, params.page);
};
