import { describe, expect, it } from 'vitest';
import cfg from '../../config/grootman.v0.json';
import { grootmanSettings } from '../../src/lib/server/grootman-settings';

describe('F204 (GM-46): the settings page says what is decided, what is a stand-in, and what is open', () => {
  const all = grootmanSettings();
  it('an open one carries no number, anywhere; every other one has its value', () => {
    for (const s of all) { if (s.state === 'open') { expect(s.value, s.name).toBeNull(); expect(s.what, s.name).not.toMatch(/\d/); } else expect(s.value, s.name).toMatch(/\d/); }
  });
  it('only the cap is decided, and the numbers are the ones the app runs on', () => {
    expect(all.filter((s) => s.state === 'decided').map((s) => s.value)).toEqual([`${cfg.startsWithAtMost} at most to start`]);
    const say = all.map((s) => s.value).join('|');
    for (const n of [`${cfg.stepBackUndoHours} hours`, `${cfg.checkIn.mostDaysAhead} days`, `${cfg.checkIn.remindMinutes} minutes`, `${cfg.tasks.mostAtOnce} at most`, '07:00 to 20:00']) expect(say).toContain(n);
  });
});
