import { describe, expect, it } from 'vitest';
import { aggregateBrotherhoodMap } from '../../src/lib/brotherhood-map.js';
import { LEAST, safeFigures, GROUPS } from '../../src/lib/server/transparency';
import { openToApplicant, openToBanned } from '../../src/lib/server/bans';
import { load } from '../../src/routes/numbers/+page.server';

/** F242 (N77) — what /numbers tells a man is what the app does: each claim is tried on the code that makes the number. */
const page = (load as unknown as () => { map: number; step: number; group: number; report: number })();
const men = (n: number, province: string) => Array.from({ length: n }, () => ({ province, optedIn: true })), row = (r: ReturnType<typeof aggregateBrotherhoodMap>, p: string) => r.provinces.find((x) => x.province === p)!;
describe('the page and the app agree', () => {
  it('the map: hidden one below the number, shown and rounded from it, only men who said yes, and no working it out', () => {
    expect(row(aggregateBrotherhoodMap(men(page.map - 1, 'Gauteng')), 'Gauteng').shownCount).toBeNull();
    const two = aggregateBrotherhoodMap([...men(page.map, 'Gauteng'), ...men(page.map + page.step + 1, 'Limpopo')]); for (const p of ['Gauteng', 'Limpopo']) expect(row(two, p).shownCount! % page.step).toBe(0);
    expect(row(aggregateBrotherhoodMap(men(50, 'Gauteng').map((m) => ({ ...m, optedIn: false }))), 'Gauteng').shownCount).toBeNull();
    const all = two.provinces.map((p) => p.province), oneShort = aggregateBrotherhoodMap(all.flatMap((p, i) => men(i ? 20 + i * 5 : 3, p))); expect(oneShort.provinces.filter((p) => p.suppressed).length, 'one hidden province hides a second').toBeGreaterThan(1);
  });
  it('the report: hidden below the number, when most is one man, and a sum whose part is hidden', () => {
    expect(page.report).toBe(LEAST); const base = Object.fromEntries(GROUPS.flatMap((g) => g.items.map(([k]) => [k, { n: 40, most: 1 }])));
    expect(safeFigures({ ...base, banned: { n: page.report - 1, most: 1 } }).banned).toBeNull(); expect(safeFigures({ ...base, banned: { n: page.report, most: 1 } }).banned).toBe(page.report); expect(safeFigures({ ...base, banned: { n: 40, most: 21 } }).banned).toBeNull(); expect(safeFigures({ ...base, kept: { n: 3, most: 1 } }).filed).toBeNull();
  });
  it('a group after a session is never smaller than the other two limits', () => { expect(page.group).toBeGreaterThanOrEqual(10); expect(page.map).toBeGreaterThanOrEqual(10); expect(page.report).toBeGreaterThanOrEqual(10); });
  it('open to everybody', () => { const u = new URL('http://x/numbers'); expect(openToBanned(u) && openToApplicant(u)).toBe(true); });
});
