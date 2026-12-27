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
export function requireStaff(locals: App.Locals, roles: readonly StaffRole[], what = 'staff role', page: { learning?: boolean } = {}): Session {
  if (!isStaff(locals.session, roles)) throw error(403, `${what} required`);
  if (needsMfaEnrolment(locals.session)) throw redirect(303, '/mfa/enrol');
  // N61 (L972): closed until he signed, unless a page says that a man in training may open it (guidance and his own things only)
  if (locals.session.trainingDue && !page.learning) throw redirect(303, '/staff/training');
  return locals.session;
}

/** His own pages while he asks to join as a professional, and after he is checked. */
export function requireApplicant(locals: App.Locals): Session {
  if (!locals.session) throw error(401, 'Sign in first.');
  if (!isPendingExpert(locals.session) && !isStaff(locals.session, ['expert'])) throw error(403, 'This page is for professionals who asked to join.');
  return locals.session;
}
