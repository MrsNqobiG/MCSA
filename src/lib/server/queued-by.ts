/**
 * L94 (pre-mortem B3; Amendment 02 Phase 1 item 14): a write that waited in the phone's queue says who queued it
 * (`queuedBy`, his handle). If the session sending it now belongs to someone else — another man signed in on the same
 * phone before signal returned — the write is refused and NOTHING is stored: it must never land under the wrong name.
 * 409 is a definite answer, so the phone drops the item instead of retrying it: only when somebody ELSE is signed in. Nobody signed in is 401
 * and the phone keeps it (F300). Since F40 a
 * live check-in or consent change carries it too: the page may be older than the session. A write with none is unaffected.
 */
export function queuedByMismatch(queuedBy: unknown, sessionHandle: string | undefined): boolean {
  if (queuedBy === undefined || queuedBy === null) return false;
  if (typeof queuedBy !== 'string' || !sessionHandle) return true;
  return queuedBy.trim().toLowerCase() !== sessionHandle.trim().toLowerCase();
}

export const NOT_YOURS = { ok: false, reason: 'queued_by_someone_else', helpUrl: '/help' } as const;
