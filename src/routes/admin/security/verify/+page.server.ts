import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';

/**
 * L370 — "Check an evidence file" (S6). Admins only, server-side (authz.ts; second factor first), like the rest of the
 * security console. The check itself runs in the admin's browser (src/lib/evidence-check.js with Web Crypto): the file,
 * which holds pseudonymous ids and staff's typed reasons, is never uploaded, and the page reads nothing from any store.
 */
export const load: PageServerLoad = async ({ locals }) => {
  requireStaff(locals, ['admin'], 'admin role');
  return {};
};
