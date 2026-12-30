import { auditEvent } from './audit';

/**
 * L350 — the WRITE half of "Who has seen my record" (N33). Kept apart from access-log.ts (the read half, which reads
 * the clinical store to find his help requests) so the enforcement queue (/moderate) can record a read without
 * importing anything that touches clinical data (two-queues boundary, M6).
 */
export type ReadKind = 'distress_review' | 'report_review' | 'report_filed' | 'edit_history' | 'rally_review' | 'booking' | 'expert_file' | 'fireside_request' | 'second_look' | 'crew_request' | 'fund_request' | 'contact_note' | 'grootman_break' | 'grootman_support' | 'grootman_away' | 'grootman_warning' | 'grootman_match' | 'grootman_leaving' | 'talk_question';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SUBJECTS = 200; // one page of a staff queue; a longer list is split into several entries

/** Record that `staff` saw the data of `subjects` (account ids). Nothing is written when no real subject is named. */
export async function recordStaffRead(staff: { accountId: string; role: string }, subjects: readonly (string | null | undefined)[], what: ReadKind): Promise<void> {
  const ids = [...new Set(subjects.filter((s): s is string => typeof s === 'string' && UUID.test(s)).map((s) => s.toLowerCase()))].filter((s) => s !== staff.accountId.toLowerCase());
  for (let i = 0; i < ids.length; i += MAX_SUBJECTS) {
    await auditEvent(staff.accountId, 'record.read', { subjects: ids.slice(i, i + MAX_SUBJECTS), what, role: staff.role });
  }
}

