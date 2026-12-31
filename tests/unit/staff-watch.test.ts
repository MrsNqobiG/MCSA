import { describe, expect, it } from 'vitest';
import monitor from '../../config/monitor.v0.json';
import watch from '../../config/security-watch.v0.json';
import { acts, marks, STAFF, SYSTEM } from '../../src/lib/server/staff-watch';

/** MD-21 (L1149): the staff page can't fall behind the watchers. */
describe('what the system watches', () => {
  it('every rule of the monitor is either about the app or told to staff', () => { expect([...SYSTEM, ...STAFF].sort()).toEqual(Object.keys(monitor.detectors).sort()); });
  it('every kind of staff event that is watched has its limit on the page', () => {
    const kinds = Object.keys(watch.kinds).filter((k) => k !== 'tripwire').sort(); // no tripwire exists yet (config notMeasured)
    expect(kinds).toEqual(['decrypt', 'export', 'login', 'login_failed', 'staff_refused']); expect(watch.notMeasured['tripwire hits']).toContain('No tripwires exist yet');
    for (const k of kinds) expect(marks.some((m) => m.limit === `More than ${watch.ceilingPerBucket[k as 'login']} ${k === 'login_failed' ? '' : 'times '}in 10 minutes`), k).toBe(true);
  });
  it('the limits that pause access are the ones in force', () => {
    const v = monitor.detectors.decrypt_volume;
    expect(acts.map((a) => Number(/\d+/.exec(a.limit)))).toEqual([v.hardCeilingPerActor, v.hardCeilingPerActor, v.hardCeiling]);
    for (const r of [...acts, ...marks]) expect(r.limit).not.toMatch(/undefined|NaN/);
  });
});
