import { describe, it, expect } from 'vitest';
import { readDays, switchDeadZone, noteSignal, enough, dropHours, dropsSoon, inWords, DAYS_KEPT, DEAD_ZONE_KEY } from '../../src/lib/dead-zone.js';

/** ST-17 (L1128): nothing is written until he switches it on; what it says comes only from what this phone saw. */
const phone = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage; };
const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 10);

describe('the dead-zone forecast', () => {
  it('off: nothing is written, however often the signal comes and goes', () => {
    const s = phone(); noteSignal(false, at(1, 18), s); noteSignal(true, at(1, 18), s);
    expect(s.getItem(DEAD_ZONE_KEY)).toBeNull();
  });
  it('three evenings lost make a usual time; two do not; an hour with signal is never named', () => {
    const s = phone(); switchDeadZone(true, s);
    for (const d of [1, 2]) { noteSignal(true, at(d, 12), s); noteSignal(false, at(d, 18), s); noteSignal(false, at(d, 19), s); }
    expect([enough(readDays(s)!), dropHours(readDays(s)!)]).toEqual([false, []]);
    noteSignal(true, at(3, 12), s); noteSignal(false, at(3, 18), s); noteSignal(false, at(3, 19), s);
    expect([enough(readDays(s)!), dropHours(readDays(s)!)]).toEqual([true, [18, 19]]);
    expect(inWords([18, 19])).toBe('18:00 to 20:00');
    expect([16, 17, 18, 19].map((h) => dropsSoon(readDays(s)!, at(4, h)))).toEqual([false, true, false, false]);
  });
  it('lost on fewer than half the days is not usual, and signal later in the hour does not undo a loss', () => {
    const s = phone(); switchDeadZone(true, s);
    for (let d = 1; d <= 8; d++) { noteSignal(d > 3, at(d, 7), s); noteSignal(true, at(d, 7), s); }
    expect(dropHours(readDays(s)!)).toEqual([]);
    expect(Object.values(readDays(s)!).filter((d) => d[7] === 'x')).toHaveLength(3);
  });
  it('keeps two weeks at most, and off deletes it all', () => {
    const s = phone(); switchDeadZone(true, s);
    for (let d = 1; d <= 20; d++) noteSignal(true, at(d, 9), s);
    expect(Object.keys(readDays(s)!)).toHaveLength(DAYS_KEPT); expect(readDays(s)!['2026-12-20']).toBeTruthy(); expect(readDays(s)!['2026-12-06']).toBeUndefined();
    expect(switchDeadZone(false, s)).toBe(true); expect(s.getItem(DEAD_ZONE_KEY)).toBeNull();
  });
  it('a phone that keeps nothing says so, and damaged marks count as nothing', () => {
    expect(switchDeadZone(true, { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} } as unknown as Storage)).toBe(false);
    const s = phone(); s.setItem(DEAD_ZONE_KEY, '{"2026-12-01":"x","hello":5'); expect(readDays(s)).toEqual({});
    s.setItem(DEAD_ZONE_KEY, '{"2026-12-01":"x"}'); expect(readDays(s)).toEqual({});
  });
  it('says stretches in words, over midnight too', () => {
    expect(inWords([0, 7, 22, 23])).toBe('07:00 to 08:00 and 22:00 to 01:00');
    expect(inWords(Array.from({ length: 24 }, (_, h) => h))).toBe('any time of day');
  });
});
