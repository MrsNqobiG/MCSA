import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { staffSummary } from '$lib/server/staff-summary';
import { expertBookingsWithMembers } from '$lib/server/bookings';

/**
 * L435 — the professional home (board screen 3, operator-approved 11 Nov). One page for a verified expert: what is
 * waiting, what he holds, whether he is on call, his sessions. Counts come from the same staffSummary the in-phone shells
 * use (L434), never a copy. NO claim, view or on-call control here: those stay on /expert (crisis path, session A), so
 * this page only links there. Same gates as /expert: a pending expert goes to the E3 wall; staff need their second factor.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const [summary, bookings] = await Promise.all([staffSummary(me), expertBookingsWithMembers(me.accountId)]);
  return {
    handle: me.handle,
    expert: summary?.expert ?? null,
    review: summary?.review ?? null,
    sessions: bookings
      .filter((b: { status: string }) => b.status === 'confirmed')
      .map((b: { id: string; memberHandle: string; mode: string; day: string; time: string; startsAt: Date | null }) => ({
        id: b.id, member: b.memberHandle, mode: b.mode, day: b.day, time: b.time, startsAt: b.startsAt ? new Date(b.startsAt).toISOString() : null
      })),
    requested: bookings.filter((b: { status: string }) => b.status === 'requested').length
  };
};
