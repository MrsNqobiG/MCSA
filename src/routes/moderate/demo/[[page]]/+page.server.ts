import { requireStaff } from '$lib/server/authz';
import { openDemo } from '$lib/server/demo-pages';
import cfg from '../../../../../config/moderator-demo.v0.json';
import type { PageServerLoad } from './$types';

/** G65: made-up screens, for moderators only. */
export const load: PageServerLoad = ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ['moderator', 'admin'], 'moderator role');
  return openDemo(cfg, params.page);
};
