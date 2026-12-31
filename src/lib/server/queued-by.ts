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

/** Every address under /api that a request for a person is sent to. tests/unit/queued-by.test.ts fails when one is made that is not here. */
export const HELP_ROUTES = ['/api/crisis/tickets', '/api/crisis/tickets/status'] as const;
/** What the refusal says: that somebody else is signed in, never who. The same word the other routes use, so the phone keeps or drops as it does there. */
export const OTHER_MAN = { ok: false, reason: 'other_man', helpUrl: '/help' } as const;

/**
 * F329: the app's page says whose page it is with every write. On a shared phone the first man's page can still be open when his sign-in has ended by
 * itself and another man has signed in: what is pressed there must not be saved as the next man's. Never for signing in or out, and never for a request for a person:
 * that one goes, without a name (/api/crisis has its own rule). It only ever refuses: who he is comes from
 * the session alone, and a request that says nothing (an old page, a form without JavaScript) is unaffected.
 */
export function otherMan(path: string, pageMan: string | null, sessionHandle: string | undefined): boolean {
  if (pageMan === null || !sessionHandle || path.startsWith('/api/auth/') || (HELP_ROUTES as readonly string[]).includes(path)) return false;
  try { return queuedByMismatch(decodeURIComponent(pageMan), sessionHandle); } catch { return true; } // not written by our page
}
