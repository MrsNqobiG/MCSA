import { requireStaff } from '$lib/server/authz';
import { find } from '$lib/server/moderator-rules';
import type { PageServerLoad } from './$types';

/** MD-19 (L1152): to look up while deciding. No personal data; a search in the address works with no scripts. */
export const load: PageServerLoad = ({ locals, url }) => {
  requireStaff(locals, ['moderator', 'admin'], 'moderator role');
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 60);
  return { q, parts: find(q) };
};
