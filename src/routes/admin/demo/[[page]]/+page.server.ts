import { requireStaff } from '$lib/server/authz';
import { openDemo } from '$lib/server/demo-pages';
import cfg from '../../../../../config/admin-demo.v0.json';
import type { PageServerLoad } from './$types';

/** G65: made-up screens, for admins only. */
export const load: PageServerLoad = ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ['admin'], 'admin role');
  return openDemo(cfg, params.page);
};
