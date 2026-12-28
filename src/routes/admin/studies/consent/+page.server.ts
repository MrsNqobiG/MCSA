import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { wordings } from '$lib/server/consent-wording';
import { consentTiers } from '$lib/server/research-consent';

// plain page: the app's own code is not loaded here
export const csr = false;
/** RS-05 (F371). Admins only. Totals that have passed the check. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = requireStaff(locals, ['admin'], 'admin role'); try { return { t: await consentTiers(me), words: wordings().get('research')?.wording ?? '' }; } catch { return { t: null, words: '' }; }
};
