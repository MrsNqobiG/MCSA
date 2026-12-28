import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { alertKeys } from '../../scripts/audit/monitor-boundary.mjs';

/** L942: the audit read only one way of writing an alert, so a detector that gives a list went unchecked. */
describe('the audit of what an alert may hold', () => {
  const core = fs.readFileSync('src/lib/server/monitor-core.js', 'utf8');
  const plant = (at: string, to: string) => { const changed = core.replace(at, to); expect(changed, at).not.toBe(core); return alertKeys(changed); };
  it('passes the real one', () => expect(alertKeys(core)).toEqual([]));
  it.each([['a burst', '[{ decryptionsInWindow:', '[{ ticketId: 1, decryptionsInWindow:'], ['one run', '({ keyRotationRuns:', '({ ticketId: 1, keyRotationRuns:'], ['a single summary', '{ unclaimedPastTimeout:', '{ ticketId: 1, unclaimedPastTimeout:']])('a name for a ticket in %s is refused', (_n, at, to) =>
    expect(plant(at, to)).toEqual(['monitor-core.js: alert key "ticketId" is not on the whitelist', 'monitor-core.js: alert key "ticketId" looks like an identifier']));
  it('a detector it can\'t read, or none at all, is a failure too', () => {
    expect(plant('? { unclaimedPastTimeout: rows[0].n } : null', '? summary : null')).toEqual(['monitor-core.js: the alert keys of "tier1_unclaimed" could not be read']);
    expect(alertKeys('')).toEqual(['monitor-core.js: no detector could be read']);
  });
});
