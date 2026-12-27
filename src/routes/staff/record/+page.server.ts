import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { myHolds, myStaffRecord, noticesRead } from '$lib/server/staff-record';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-42, MD-22 (F164). His own only: the session decides whose, and nothing in the address can name another person. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role', { learning: true }), b = url.searchParams.get('before'), before = b && /^\d{1,18}$/.test(b) ? b : null;
  const desk = me.role === 'expert' ? '/expert' : me.role === 'moderator' ? '/moderate' : '/admin';
  try {
    const [log, holds, notices] = await Promise.all([myStaffRecord(me.accountId, before), before ? [] : myHolds(me.accountId), before ? [] : noticesRead(me.accountId)]);
    return { down: false, desk, paged: !!before, ...log, holds, notices };
  } catch { return { down: true, desk, paged: !!before, lines: [], older: null, holds: [], notices: [] }; }
};
