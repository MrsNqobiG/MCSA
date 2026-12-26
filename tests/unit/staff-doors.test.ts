import { describe, it, expect } from 'vitest';
import { isPendingExpert, isStaff, needsMfaEnrolment, requireStaff, type StaffRole } from '../../src/lib/server/authz';

/** L803: every kind of account at every staff door. The table is written out by hand, not worked out from the code it checks. */
const who = (role: string, expertStatus = 'none', mfaEnrolled = true) => ({ id: 's', accountId: 'a', handle: 'h', role, expertStatus, mfaEnrolled }) as unknown as NonNullable<App.Locals['session']>;
const DOORS: StaffRole[] = ['expert', 'moderator', 'admin'];
//            role         checks       the doors he may open   an expert still waiting for checks
const PEOPLE: [string, string, StaffRole[], boolean][] = [
  ['member', 'none', [], false],
  ['member', 'verified', [], false], // was an expert once: the role decides
  ['expert', 'pending', [], true],
  ['expert', 'declined', [], true],
  ['expert', 'none', [], true],
  ['expert', 'verified', ['expert'], false],
  ['moderator', 'none', ['moderator'], false],
  ['admin', 'none', ['admin'], false]
];
const thrown = (f: () => unknown) => { try { f(); } catch (e) { return e as { status: number; location?: string; body?: { message: string } }; } return null; };

describe('staff doors', () => {
  for (const [role, checks, opens, waiting] of PEOPLE) it(`${role} (${checks}) opens: ${opens.join(', ') || 'nothing'}`, () => {
    const s = who(role, checks), noCode = who(role, checks, false);
    for (const door of DOORS) {
      const may = opens.includes(door);
      expect(isStaff(s, [door]), door).toBe(may);
      if (may) {
        expect(requireStaff({ session: s } as App.Locals, [door])).toBe(s);
        expect(thrown(() => requireStaff({ session: noCode } as App.Locals, [door]))).toMatchObject({ status: 303, location: '/mfa/enrol' });
      } else for (const x of [s, noCode]) expect(thrown(() => requireStaff({ session: x } as App.Locals, [door])), door).toMatchObject({ status: 403, body: { message: 'staff role required' } });
    }
    expect(isStaff(s, DOORS)).toBe(opens.length > 0);
    expect(isStaff(s, [])).toBe(false);
    expect(isPendingExpert(s)).toBe(waiting);
    expect([needsMfaEnrolment(s), needsMfaEnrolment(noCode)]).toEqual([false, opens.length > 0]);
  });

  it('nobody signed in opens nothing and is asked for nothing', () => {
    for (const none of [null, undefined] as never[]) {
      expect(isStaff(none, DOORS)).toBe(false);
      expect(isPendingExpert(none)).toBe(false);
      expect(needsMfaEnrolment(none)).toBe(false);
      expect(thrown(() => requireStaff({ session: none } as App.Locals, DOORS, 'an admin'))).toMatchObject({ status: 403, body: { message: 'an admin required' } });
    }
  });
});
