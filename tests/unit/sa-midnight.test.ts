import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { msToWait, saNow } from '../e2e/sa-midnight';

/** L790: no browser test may leave itself out because of the time of day. CI counts a skip as a failure, so it failed at midnight. */
const MIDNIGHT = Date.parse('2026-12-26T00:00:00+02:00');
describe('a test that needs one South African day', () => {
  it('starts at once at any time but just before midnight', () => {
    for (let m = 0; m < 24 * 60 - 2; m++) expect(msToWait(90_000, MIDNIGHT + m * 60_000)).toBe(0);
  });
  it('waits just past midnight when midnight falls inside the time it needs, never longer', () => {
    for (let left = 1; left <= 120_000; left += 997) {
      const now = MIDNIGHT - left, wait = msToWait(120_000, now);
      expect(wait).toBe(left + 1_000);
      expect(saNow(now + wait).getUTCDate()).toBe(saNow(now + wait + 120_000).getUTCDate());
    }
    expect(msToWait(120_000, MIDNIGHT - 120_001)).toBe(0);
    expect(msToWait(120_000, MIDNIGHT)).toBe(0);
  });
});
it('no browser test skips itself by the clock', () => {
  const bad = fs.readdirSync('tests/e2e').filter((f) => f.endsWith('.ts')).flatMap((f) =>
    fs.readFileSync(`tests/e2e/${f}`, 'utf8').split('\n').flatMap((l, i) => (/\btest\.(skip|fixme)\(.*(getUTC|getHours|getMinutes|getDay|Date\.now|new Date|day changes)/.test(l) ? [`${f}:${i + 1}`] : [])));
  expect(bad).toEqual([]);
});
