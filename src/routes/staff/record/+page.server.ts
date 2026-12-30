import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { myPart } from '$lib/server/flexes';
import { noticeRead } from '$lib/server/staff-notice';
import { myHolds, myStaffRecord } from '$lib/server/staff-record';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-42, MD-22 (F164). His own only: the session decides whose, and nothing in the address can name another person. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role'), b = url.searchParams.get('before'), before = b && /^\d{1,18}$/.test(b) ? b : null;
  const desk = me.role === 'expert' ? '/expert' : me.role === 'moderator' ? '/moderate' : '/admin';
  try {
    const [log, holds, staff, pro, flexes] = await Promise.all([myStaffRecord(me.accountId, before), before ? [] : myHolds(me.accountId), before ? null : noticeRead(me.accountId), before || me.role !== 'expert' ? null : noticeRead(me.accountId, 'pro'), before || me.role !== 'moderator' ? null : myPart(me.accountId, 'moderator')]);
    // F356: what he was told, and when he read it. Every member of staff has the first; a professional also has his own
    const notices = before ? [] : [{ name: 'What is written down about you', href: '/staff/notice', read: staff }, ...(me.role === 'expert' ? [{ name: 'The notice for professionals', href: '/expert/notice', read: pro }] : [])];
    return { down: false, desk, paged: !!before, ...log, holds, notices, flexes };
  } catch { return { down: true, desk, paged: !!before, lines: [], older: null, holds: [], notices: [], flexes: null }; }
};
