import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { checkChain, lastCheck } from '$lib/server/chain-check';

/**
 * L351 — N73 "Audit chain verify", for admins only (server-side, authz.ts; MFA first for a privileged role).
 * The check is a POST (a button), so a link or a prefetch never starts a walk of the whole log. Counts only.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { last: await lastCheck() };
};

export const actions: Actions = {
  check: async ({ locals }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    return { result: await checkChain(me) };
  }
};
