import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import type { PageServerLoad } from './$types';
import { decidedReports, decidedRooms, MODERATORS, type DecidedReport } from '$lib/server/reports';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

/**
 * GH2: the moderators' decision log (the Gemini moderation-log idea, rebuilt on our own enforcement
 * queue — no new store, role or table). Decided reports only, newest decision first. Server-side
 * role check; opening it is a logged, justified privileged view, as on /moderate. The men whose
 * post or profile is named here see the read in their access log (N33); their ids never reach the page.
 */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
  const why = await reasonFor(me.accountId, 'decisions', url);
  const room = (url.searchParams.get('room') ?? '').slice(0, 100);
  const empty = { why, room, rooms: [] as { id: string; name: string }[], items: [] as DecidedReport[], next: null as string | null, paged: false, badCursor: false };
  if (!why) return { ...empty, needsWhy: true };
  const before = url.searchParams.get('before') ?? undefined;
  let page: Awaited<ReturnType<typeof decidedReports>>;
  try {
    page = await decidedReports(me, { before, room: room || undefined });
  } catch (e) {
    if (e instanceof Error && e.message === 'bad cursor') return { ...empty, needsWhy: false, badCursor: true };
    throw e;
  }
  await auditEvent(me.accountId, 'moderate.decisions_viewed', { reason: why.slice(0, 200) });
  await recordStaffRead(me, page.subjects, 'report_review');
  return { why, room, rooms: await decidedRooms(me), items: page.items, next: page.next, paged: before !== undefined, badCursor: false, needsWhy: false };
};
