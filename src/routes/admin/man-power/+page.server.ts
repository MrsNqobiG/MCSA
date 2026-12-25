import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import cfg from '../../../../config/man-power.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;
/** AD-13 (F213). The same settings the app pays out by. tests/unit/app-settings.test.ts holds "works" to the code. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { kinds: cfg.kinds.map((k) => ({ points: k.points, how: k.how, works: k.id !== 'action' })), dayMax: cfg.dayMax, never: cfg.never, what: cfg.what, keeps: cfg.keeps };
};
