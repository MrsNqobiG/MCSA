// A13 Majita map disclosure control (Gemini batch 00, reviewed 19 Dec 2026; rule: docs/plan/roles-walkthrough-2026-11-10.md
// line 69, docs/plan/v2-worklist.md #247): province counts only, no pins, small counts hidden, rounded, opt-in men only,
// and secondary suppression so one hidden row cannot be recovered from the national total.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { aggregateBrotherhoodMap, MAP_CONFIG, SA_PROVINCES } from '../../src/lib/brotherhood-map.js';

const rawCfg = fs.readFileSync('config/brotherhood-map.v0.json', 'utf8');

describe('A13 Brotherhood map: province counts only, small counts hidden, opt-in only', () => {
  it('marks the suppression threshold CLINICIAN-UNSIGNED and explicitly disables pins', () => {
    expect(rawCfg).toContain('⟦CLINICIAN-UNSIGNED⟧');
    expect(MAP_CONFIG.allowPins).toBe(false);
    expect(MAP_CONFIG.optInOnly).toBe(true);
    expect(MAP_CONFIG.minProvinceCount).toBeGreaterThanOrEqual(10);
    expect(SA_PROVINCES).toHaveLength(9);
  });

  it('counts only opted-in men, suppresses small province totals, and rounds visible totals', () => {
    const entries = [
      // 13 opted-in in Gauteng -> rounds to 15
      ...Array.from({ length: 13 }, () => ({ province: 'Gauteng', optedIn: true })),
      // 20 opted-OUT in Gauteng -> must be completely excluded
      ...Array.from({ length: 20 }, () => ({ province: 'Gauteng', optedIn: false })),
      // 9 opted-in in Western Cape -> below threshold of 10, must be suppressed
      ...Array.from({ length: 9 }, () => ({ province: 'Western Cape', optedIn: true })),
      // Invalid province -> never creates a bogus row, still counts toward national opt-in total
      { province: 'Cape Town CBD', optedIn: true }
    ];

    const out = aggregateBrotherhoodMap(entries);
    expect(out.allowPins).toBe(false);
    expect(out.optInOnly).toBe(true);
    expect(out.nationalSuppressed).toBe(false);
    // 13 + 9 + 1 = 23 opted-in -> rounds to 25 (opted-out 20 ignored)
    expect(out.nationalShownCount).toBe(25);

    const gp = out.provinces.find((p) => p.province === 'Gauteng')!;
    expect(gp.suppressed).toBe(false);
    expect(gp.shownCount).toBe(15);

    const wc = out.provinces.find((p) => p.province === 'Western Cape')!;
    expect(wc.suppressed).toBe(true);
    expect(wc.shownCount).toBeNull();
    expect(wc.label).toBe(MAP_CONFIG.copy.suppressedLabel);

    // Strictly alphabetical, never ranked by count
    expect(out.provinces.map((p) => p.province)).toEqual([...SA_PROVINCES]);
    // No pin, coordinate, handle, or ID fields leak anywhere
    expect(JSON.stringify(out)).not.toMatch(/\b(lat|lng|lon|pin|pins|coords|handle|accountId)\b/i);
  });

  it('suppresses national total too when fewer than minProvinceCount men have opted in', () => {
    const out = aggregateBrotherhoodMap([
      { province: 'Limpopo', optedIn: true },
      { province: 'Limpopo', optedIn: true },
      { province: 'Gauteng', optedIn: false }
    ]);
    expect(out.nationalSuppressed).toBe(true);
    expect(out.nationalShownCount).toBeNull();
    expect(out.provinces.every((p) => p.suppressed && p.shownCount === null)).toBe(true);
  });

  it('hides a second province when only one is hidden, so the national total cannot reveal it', () => {
    const entries = SA_PROVINCES.flatMap((p, i) =>
      Array.from({ length: p === 'Limpopo' ? 3 : 20 + i }, () => ({ province: p, optedIn: true }))
    );
    const out = aggregateBrotherhoodMap(entries);
    expect(out.nationalSuppressed).toBe(false);
    const hidden = out.provinces.filter((p) => p.suppressed).map((p) => p.province);
    expect(hidden).toContain('Limpopo');
    expect(hidden).toHaveLength(2);
    // the second one hidden is the smallest shown row (Eastern Cape: 20, the first alphabetically)
    expect(hidden).toContain('Eastern Cape');
  });
});
