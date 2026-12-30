import { describe, expect, it } from 'vitest';
import monitor from '../../config/monitor.v0.json';
import watch from '../../config/security-watch.v0.json';
import { ABOUT_APP, ABOUT_YOU } from '../../src/lib/server/staff-watch';

/** F165 (MD-21) — no check runs on staff, or on the app, that the page leaves out. */
describe('what the system watches', () => {
  const said = [...ABOUT_YOU, ...ABOUT_APP].flatMap((x) => x.on);
  it('every check in both configs is on the page once, and the page claims none that does not exist', () => {
    const real = [...Object.keys(monitor.detectors), ...Object.keys(watch.kinds), 'iforest'];
    expect([...said].sort()).toEqual([...real].sort());
  });
  it('the numbers are the ones in use', () => {
    const t = JSON.stringify([ABOUT_YOU, ABOUT_APP]);
    expect(t).toContain(`more than ${monitor.detectors.decrypt_volume.hardCeilingPerActor} in an hour`); expect(t).toContain(`${watch.ceilingPerBucket.login_failed} that failed`); expect(t).toContain('between 23:00 and 05:00');
    expect(t).not.toMatch(/undefined|NaN/);
  });
});
