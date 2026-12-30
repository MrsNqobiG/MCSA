import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { grootmanSettings } from '$lib/server/grootman-settings';

// plain page: the app's own code is not loaded here
export const csr = false;
/** GM-46 (F204). To read only: a number changes when the operator decides it, in the settings file, where the change is kept with who and when. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { settings: grootmanSettings() };
};
