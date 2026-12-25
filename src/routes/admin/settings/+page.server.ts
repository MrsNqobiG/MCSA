import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { appSettings, aiLine } from '$lib/server/app-settings';

// plain page: the app's own code is not loaded here
export const csr = false;
/** AD-14 (F213). To read only: a number changes in the settings files, where the change is kept with who and when. */
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { settings: appSettings(), ai: aiLine() };
};
