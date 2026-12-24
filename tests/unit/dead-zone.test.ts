// F66 (ST-17): the dead-zone forecast, on the phone only.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { DAYS_KEPT, DAYS_NEEDED, forecast, fresh, learnedFrom, noted, noteSignal, readLearned, writeLearned, type Learned } from '../../src/lib/dead-zone';

const at = (day: number, hour: number) => new Date(2026, 0, day, hour, 30);
/** `days` days in a row, each given its notes by f; then one more empty morning, so the last day is counted too */
const fill = (days: number, f: (l: Learned, day: number) => Learned, from = fresh()) => { let l = from; for (let d = 1; d <= days; d++) l = f(l, d); return l; };
const lostAt = (hours: number[]) => (x: Learned, d: number) => hours.reduce((y, h) => noted(y, false, at(d, h)), x);

describe('dead-zone forecast', () => {
  it('is on until he switches it off; off, it notes nothing and says nothing', () => {
    expect(learnedFrom(null)).toEqual(fresh());
    expect(fresh().on).toBe(true);
    const off = fresh(false);
    expect(noted(off, false, at(1, 17))).toBe(off);
    expect(forecast(off)).toEqual({ state: 'off' });
    expect(learnedFrom(JSON.stringify(off)).on).toBe(false);
  });
  it('says nothing until it has seen enough days, and says how many it has (today counts)', () => {
    const l = fill(DAYS_NEEDED - 1, lostAt([17]));
    expect(forecast(l)).toEqual({ state: 'learning', days: DAYS_NEEDED - 1 });
    expect(forecast(noted(l, false, at(DAYS_NEEDED, 17)))).toEqual({ state: 'drops', days: DAYS_NEEDED, spans: ['17:00 to 18:00'] });
  });
  it('names an hour only when nothing was answered in it on at least half the days it was seen, over three days or more', () => {
    // 17:00 lost on 4 of 8 days; 09:00 always answered; 20:00 lost twice, seen twice (too few days); 13:00 lost on 3 of 8
    const l = fill(8, (x, d) => {
      let y = noted(x, true, at(d, 9));
      y = noted(y, d > 4, at(d, 17));
      if (d <= 2) y = noted(y, false, at(d, 20));
      return noted(y, d > 3, at(d, 13));
    });
    expect(forecast(l)).toEqual({ state: 'drops', days: 8, spans: ['17:00 to 18:00'] });
  });
  it('one lost try in an hour that also got an answer is not a drop: forty answers and a time-out do not name the hour', () => {
    const l = fill(8, (x, d) => noted(noted(x, true, at(d, 19)), false, at(d, 19)));
    expect(forecast(l)).toEqual({ state: 'steady', days: 8 });
  });
  it('scattered failures, never the same hour three times, name no hour', () => {
    expect(forecast(fill(7, (x, d) => noted(x, false, at(d, d))))).toEqual({ state: 'steady', days: 7 });
  });
  it('hours in a row read as one span; a stretch over midnight is one span; every hour reads "all day"', () => {
    expect(forecast(fill(7, lostAt([17, 18, 3]))).state === 'drops' && (forecast(fill(7, lostAt([17, 18, 3]))) as { spans: string[] }).spans).toEqual(['03:00 to 04:00', '17:00 to 19:00']);
    expect((forecast(fill(7, lostAt([23, 0, 1, 12]))) as { spans: string[] }).spans).toEqual(['12:00 to 13:00', '23:00 to 02:00']);
    expect((forecast(fill(7, lostAt([23]))) as { spans: string[] }).spans).toEqual(['23:00 to 00:00']);
    expect((forecast(fill(7, lostAt(Array.from({ length: 24 }, (_, h) => h)))) as { spans: string[] }).spans).toEqual(['all day']);
  });
  it('keeps no list of dates: only today, and a count of days for each hour', () => {
    const l = fill(9, lostAt([17]));
    expect(Object.keys(l).sort()).toEqual(['day', 'days', 'lost', 'on', 'seen', 'today']);
    expect(l.day).toBe('2026-01-09');
    expect(JSON.stringify(l)).not.toMatch(/2026-01-0[1-8]/);
    expect([l.days, l.seen[17], l.lost[17]]).toEqual([8, 8, 8]);
  });
  it('a note that adds nothing returns the same object, so nothing is written', () => {
    const l = noted(fresh(), true, at(1, 9));
    expect(noted(l, true, at(1, 9))).toBe(l);
    expect(noted(l, false, at(1, 9))).not.toBe(l);
  });
  it('old days fade once it has enough, so a changed routine shows; the day count never passes the limit', () => {
    let l = fill(DAYS_KEPT + 20, lostAt([17]));
    expect(forecast(l)).toMatchObject({ state: 'drops', days: DAYS_KEPT, spans: ['17:00 to 18:00'] });
    for (let d = 1; d <= 60; d++) l = noted(l, true, new Date(2026, 5, d, 17));
    expect(forecast(l)).toEqual({ state: 'steady', days: DAYS_KEPT });
    expect(Math.max(...l.seen)).toBeLessThanOrEqual(DAYS_KEPT);
  });
  it('a clock that jumps back is just another day', () => {
    const l = noted(noted(fresh(), false, at(20, 17)), false, at(3, 17));
    expect([l.day, l.days, l.seen[17]]).toEqual(['2026-01-03', 1, 1]);
  });
  it('reads storage safely: junk, wrong shapes and impossible numbers are dropped', () => {
    expect(learnedFrom('{{')).toEqual(fresh());
    expect(learnedFrom('[1,2]')).toEqual(fresh());
    expect(learnedFrom(JSON.stringify({ on: false, seen: [1], lost: 'x' }))).toEqual(fresh(false));
    const seen = Array<number>(24).fill(2), lost = Array<number>(24).fill(9);
    seen[3] = -4; seen[4] = 1e9;
    const l = learnedFrom(JSON.stringify({ on: true, day: 'yesterday', today: [2 ** 30 + 5, 1.5], days: 4000, seen, lost }));
    expect([l.day, l.today, l.days, l.seen[3], l.seen[4], l.seen[5], l.lost[5], l.lost[3]]).toEqual(['', [5, 0], 0, 0, 0, 2, 2, 0]);
  });
});

describe('dead-zone on a phone', () => {
  afterEach(() => vi.unstubAllGlobals());
  const phone = (over: Partial<Storage> = {}) => { const kept = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), ...over }); return kept; };
  it('notes an answer and no answer, and writes only when there is something new', () => {
    const kept = phone(), set = vi.spyOn(localStorage, 'setItem');
    noteSignal(true, at(1, 9)); noteSignal(true, at(1, 9)); noteSignal(false, at(1, 10));
    expect(set).toHaveBeenCalledTimes(2);
    expect(readLearned()?.today).toEqual([1 << 9, 1 << 10]);
    expect(kept.size).toBe(1);
  });
  it('off: nothing is written', () => {
    phone();
    writeLearned(fresh(false));
    const set = vi.spyOn(localStorage, 'setItem');
    noteSignal(false, at(1, 9));
    expect(set).not.toHaveBeenCalled();
  });
  it('a phone that refuses storage: nothing throws, reading says so, writing says so', () => {
    phone({ getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } });
    expect(() => noteSignal(false)).not.toThrow();
    expect(readLearned()).toBeNull();
    expect(writeLearned(fresh())).toBe(false);
    vi.unstubAllGlobals(); // and no storage at all (a server, an old browser)
    expect(() => noteSignal(true)).not.toThrow();
    expect(readLearned()).toBeNull();
  });
});
