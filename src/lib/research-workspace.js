// Disclosure-control helpers for synthetic aggregate previews (sponsor and public impact pages).
// Reviewed from a Gemini batch-19 handback (19 Dec 2026): everything else in that batch (research console,
// study register, AI gate, exports) was dropped — see BUILD_LEDGER.md. Pure functions, no network, no AI.
// The thresholds below are NOT sourced from any document in docs/: they are config marked
// ⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧ in config/research-workspace.v0.json until the operator (and a
// statistician / the Information Officer) sets them.
import cfg from '../../config/research-workspace.v0.json';

export const RESEARCH_WORKSPACE = cfg;
export const MIN_DISCLOSURE_CELL = cfg.disclosureRule.minCell;
export const ROUNDING_STEP = cfg.disclosureRule.roundTo;
/** F449: more than this part of all the men in one group, and the table tells the answer of any man known to be in it */
export const MAX_SHARE = cfg.disclosureRule.maxShare;

/**
 * Statistical disclosure control for one count: a cell below MIN_DISCLOSURE_CELL is suppressed;
 * any other cell is rounded to the nearest ROUNDING_STEP. Bad input counts as zero (suppressed).
 * @param {unknown} rawCount
 * @returns {{ suppressed: boolean, rounded: number | null, display: string, kMin: number }}
 */
export function applyDisclosureRule(rawCount) {
  const n = Math.max(0, Math.floor(Number(rawCount) || 0));
  if (n < MIN_DISCLOSURE_CELL) {
    return { suppressed: true, rounded: null, display: `Hidden (fewer than ${MIN_DISCLOSURE_CELL})`, kMin: MIN_DISCLOSURE_CELL };
  }
  const rounded = Math.round(n / ROUNDING_STEP) * ROUNDING_STEP;
  return { suppressed: false, rounded, display: `About ${rounded} (rounded to ${ROUNDING_STEP})`, kMin: MIN_DISCLOSURE_CELL };
}

/**
 * Project a (synthetic) sponsor pool summary through the disclosure rule. Only totals leave this
 * function — never handles, quotes or single bookings (the input carries none).
 * @param {typeof cfg.demoSponsorSummary} raw
 */
export function projectSponsorAggregatePool(raw) {
  return {
    sponsorName: raw.sponsorName,
    poolCode: raw.poolCode,
    sessionsFunded: raw.sessionsFunded,
    sessionsCompleted: applyDisclosureRule(raw.sessionsCompletedRaw),
    sessionsReserved: applyDisclosureRule(raw.sessionsReservedRaw),
    uniqueMen: applyDisclosureRule(raw.uniqueMenRaw),
    brothersFundGrants: applyDisclosureRule(raw.brothersFundGrantsRaw),
    provinces: raw.provinceBreakdown.map((p) => ({ province: p.province, ...applyDisclosureRule(p.rawCount) })),
    themes: raw.themeBreakdown.map((t) => ({ theme: t.theme, ...applyDisclosureRule(t.rawCount) })),
    exposesMemberIdentities: false
  };
}
