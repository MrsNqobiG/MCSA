import { error, redirect } from '@sveltejs/kit';

/**
 * Server-side authorisation for every staff surface (CLAUDE.md §2: UI hiding is never access
 * control; §4: pending experts can reach no user content). One function, used by every staff
 * page loader, form action and API route — scripts/audit/staff-authz.mjs fails the build if a
 * staff route does not import it.
 *
 * M3.0 (23 Sep): an expert is staff only once a PERSON has verified them (`expert_status =
 * 'verified'`, a logged decision). A pending expert holds an expert role and nothing else: no
 * ticket, no queue, no clinical record. Moderators and admins are staff by role.
 */
export type StaffRole = 'expert' | 'moderator' | 'admin';
export type Session = NonNullable<App.Locals['session']>;

/** The session lookup FAILED (hooks.server.ts): he may well be signed in. So a page says it could not load, a form says "not
 *  sent" and hands his words back, and nothing tells him to sign in. Every page that asks "is there a session?" asks this first. */
export const notKnown = (locals: App.Locals): boolean => !locals.session && locals.sessionUnknown === true;
export const NOT_SENT = 'Not sent. Please try again.'; // ⟦COPY-UNREVIEWED⟧

/** Is this session allowed on a surface open to `roles`? (Pure; no throw.) */
export function isStaff(session: App.Locals['session'], roles: readonly StaffRole[]): session is Session {
  if (!session) return false;
  if (!(roles as readonly string[]).includes(session.role)) return false;
  if (session.role === 'expert' && session.expertStatus !== 'verified') return false;
  return true;
}

/** True for an expert account that exists but has not been verified by a person yet. */
export function isPendingExpert(session: App.Locals['session']): boolean {
  return !!session && session.role === 'expert' && session.expertStatus !== 'verified';
}

/** Staff who have not enrolled a second factor yet (M3.4): every staff surface sends them to enrol first. */
export function needsMfaEnrolment(session: App.Locals['session']): boolean {
  return !!session && isStaff(session, ['expert', 'moderator', 'admin']) && !session.mfaEnrolled;
}

/** Throws 403 unless the session is verified staff in one of `roles` — and redirects to MFA enrolment when the role has none. Returns the session. */
export function requireStaff(locals: App.Locals, roles: readonly StaffRole[], what = 'staff role'): Session {
  // the lookup failed: he may well be on call, so never "you are not allowed"
  if (!locals.session && locals.sessionUnknown) throw error(503, 'We could not check who you are just now. Try again in a moment.');
  if (!isStaff(locals.session, roles)) throw error(403, `${what} required`);
  if (needsMfaEnrolment(locals.session)) throw redirect(303, '/mfa/enrol');
  return locals.session;
}
