// Disclosure-control helpers kept from the Gemini batch-19 handback (review 19 Dec 2026).
// Behaviour evidence for src/lib/research-workspace.js; the thresholds are OPEN-OPERATOR config.
import { describe, it, expect } from 'vitest';
import {
  RESEARCH_WORKSPACE,
  MIN_DISCLOSURE_CELL,
  ROUNDING_STEP,
  applyDisclosureRule,
  projectSponsorAggregatePool
} from '../../src/lib/research-workspace.js';

describe('research-workspace disclosure rule', () => {
  it('reads its thresholds from config, which marks them unsourced and open for the operator', () => {
    expect(MIN_DISCLOSURE_CELL).toBe(RESEARCH_WORKSPACE.disclosureRule.minCell);
    expect(ROUNDING_STEP).toBe(RESEARCH_WORKSPACE.disclosureRule.roundTo);
    expect(RESEARCH_WORKSPACE.disclosureRule.note).toMatch(/OPEN-OPERATOR/);
    expect(RESEARCH_WORKSPACE.disclosureRule.note).toMatch(/NEEDS-SOURCE/);
  });

  it('hides any cell below the minimum and rounds the rest', () => {
    const below = MIN_DISCLOSURE_CELL - 1;
    expect(applyDisclosureRule(below)).toMatchObject({ suppressed: true, rounded: null });
    expect(applyDisclosureRule(0)).toMatchObject({ suppressed: true, rounded: null });
    expect(applyDisclosureRule(MIN_DISCLOSURE_CELL)).toMatchObject({ suppressed: false });
    const r = applyDisclosureRule(64).rounded as number;
    expect(r % ROUNDING_STEP).toBe(0);
    expect(Math.abs(r - 64)).toBeLessThanOrEqual(ROUNDING_STEP / 2);
  });

  it('treats junk input as zero (hidden), never as a number to show', () => {
    for (const bad of [undefined, null, 'abc', -5, NaN]) {
      expect(applyDisclosureRule(bad)).toMatchObject({ suppressed: true, rounded: null });
    }
  });

  it('projects a sponsor pool to totals only — no raw small cell survives', () => {
    const out = projectSponsorAggregatePool(RESEARCH_WORKSPACE.demoSponsorSummary);
    expect(out.exposesMemberIdentities).toBe(false);
    const cells = [out.sessionsCompleted, out.sessionsReserved, out.uniqueMen, out.brothersFundGrants, ...out.provinces, ...out.themes];
    for (const c of cells) {
      if (c.suppressed) expect(c.rounded).toBeNull();
      else expect((c.rounded as number) >= MIN_DISCLOSURE_CELL - ROUNDING_STEP).toBe(true);
    }
    const nc = out.provinces.find((p) => p.province === 'Northern Cape');
    expect(nc?.suppressed).toBe(true);
    expect(JSON.stringify(out)).not.toMatch(/rawCount|Raw/);
  });

  it('carries only synthetic, labelled demo figures', () => {
    expect(RESEARCH_WORKSPACE.demoSponsorSummary.sponsorName).toMatch(/synthetic/i);
    for (const row of RESEARCH_WORKSPACE.demoTierARows) expect(row.dimension).toMatch(/synthetic/i);
  });
});
