import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { notesDesk, PAGE } from '$lib/server/session-notes';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** F352: who asked for something, and his sessions with the state of each note. No word of a note is opened here. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role'), page = Math.min(1000, Math.max(0, Math.trunc(Number(url.searchParams.get('page')) || 0)));
  try {
    const { men, ...d } = await notesDesk(me.accountId, page); await recordStaffRead(me, men, 'booking');
    return { down: false, page, size: PAGE, ...d };
  } catch { return { down: true, page, size: PAGE, asks: [], sessions: [], total: 0 }; }
};
