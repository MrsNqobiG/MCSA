import { isStaff, needsMfaEnrolment } from './authz';

/**
 * L374 — the /admin role gate (CLAUDE.md §2: deny-by-default RBAC; server-side authorisation on every staff surface).
 * The hook asks this BEFORE any route runs, for every request whose path is under /admin: pages, form actions, page
 * data (__data.json), endpoints, and paths no route matches yet. A page added later is refused to a non-admin even if
 * its own handler forgets requireStaff. The decision is requireStaff(['admin'])'s, from the same pure functions:
 *   not an admin (signed out, member, pending or verified expert, moderator) → 403
 *   an admin with no second factor yet                                       → 303 to /mfa/enrol
 *   an enrolled admin                                                        → null (the route runs, and checks again)
 * Pure: no I/O, no throw. The path is decoded and its slashes collapsed first, so an encoded or doubled path that the
 * router would still send to /admin is gated too.
 */
export type GateAnswer = { status: 403 } | { status: 303; location: '/mfa/enrol' } | null;

const ADMIN = /^\/admin(\/|$)/;

function normalise(pathname: string): string {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* a malformed escape: judge the raw path */ }
  return p.replace(/\/{2,}/g, '/');
}

export function adminGate(pathname: string, session: App.Locals['session']): GateAnswer {
  if (!ADMIN.test(normalise(pathname))) return null;
  if (!isStaff(session, ['admin'])) return { status: 403 };
  if (needsMfaEnrolment(session)) return { status: 303, location: '/mfa/enrol' };
  return null;
}
