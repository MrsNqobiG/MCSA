// A13 Majita map: the disclosure-control rule for its counts (Gemini batch 00, reviewed 19 Dec 2026).
// Source of the rule: docs/plan/roles-walkthrough-2026-11-10.md line 69 ("rows with fewer than 10 are hidden, counts
// rounded to 5, no worst province") and docs/plan/v2-worklist.md #247 ("suppress under 10, round to 5, secondary
// suppression"). Province-level counts only, no pins, only men who opted in are counted, provinces in alphabetical order
// (never ranked by count). The threshold and step are config values awaiting sign-off (config/brotherhood-map.v0.json).
// Secondary suppression: when exactly one province is hidden, the smallest shown province is hidden too, so the hidden
// one cannot be worked out by subtracting the shown rows from the national total. Not built: the server side
// (no map API exists in this branch); this module is the rule any such API must use.
import cfg from '../../config/brotherhood-map.v0.json';

/**
 * @typedef {{ province?: string | null, optedIn?: boolean }} MapOptInEntry
 * @typedef {{
 *   province: string,
 *   shownCount: number | null,
 *   suppressed: boolean,
 *   label: string
 * }} ProvinceCountRow
 * @typedef {{
 *   allowPins: false,
 *   optInOnly: true,
 *   minProvinceCount: number,
 *   roundTo: number,
 *   nationalShownCount: number | null,
 *   nationalSuppressed: boolean,
 *   provinces: ProvinceCountRow[]
 * }} BrotherhoodMapSummary
 */

export const MAP_CONFIG = cfg;
export const SA_PROVINCES = /** @type {readonly string[]} */ ([...cfg.provinces].sort());

/**
 * Round a count >= minCount to the configured step, never dropping below minCount.
 * Returns null if below minCount so small counts are never revealed.
 * @param {number} raw
 * @param {number} minCount
 * @param {number} roundTo
 * @returns {number | null}
 */
function safeRoundedCount(raw, minCount, roundTo) {
  if (raw < minCount) return null;
  const step = Math.max(1, Math.floor(roundTo));
  const rounded = Math.round(raw / step) * step;
  return Math.max(minCount, rounded);
}

/**
 * Aggregate opted-in men into province-level counts with small-cell suppression.
 * Never returns pins, coordinates, handles, or account IDs.
 * @param {readonly MapOptInEntry[]} entries
 * @param {{ minProvinceCount?: number, roundTo?: number }} [overrides]
 * @returns {BrotherhoodMapSummary}
 */
export function aggregateBrotherhoodMap(entries, overrides = {}) {
  const minCount = Math.max(1, Math.floor(overrides.minProvinceCount ?? cfg.minProvinceCount));
  const roundTo = Math.max(1, Math.floor(overrides.roundTo ?? cfg.roundTo));
  const validProvinces = new Set(SA_PROVINCES);

  /** @type {Map<string, number>} */
  const rawByProvince = new Map(SA_PROVINCES.map((p) => [p, 0]));
  let rawNational = 0;

  for (const entry of entries ?? []) {
    if (!entry || entry.optedIn !== true) continue;
    rawNational += 1;
    const prov = typeof entry.province === 'string' ? entry.province.trim() : '';
    if (validProvinces.has(prov)) {
      rawByProvince.set(prov, (rawByProvince.get(prov) ?? 0) + 1);
    }
  }

  const nationalShownCount = safeRoundedCount(rawNational, minCount, roundTo);

  // secondary suppression: one lone hidden row could be recovered from the national total, so hide one more
  const shown = SA_PROVINCES.filter((p) => safeRoundedCount(rawByProvince.get(p) ?? 0, minCount, roundTo) !== null);
  /** @type {Set<string>} */
  const alsoHide = new Set();
  if (nationalShownCount !== null && SA_PROVINCES.length - shown.length === 1 && shown.length > 0) {
    const smallest = [...shown].sort((a, b) => (rawByProvince.get(a) ?? 0) - (rawByProvince.get(b) ?? 0) || a.localeCompare(b))[0];
    alsoHide.add(smallest);
  }

  /** @type {ProvinceCountRow[]} */
  const provinces = SA_PROVINCES.map((province) => {
    const raw = rawByProvince.get(province) ?? 0;
    const shownCount = alsoHide.has(province) ? null : safeRoundedCount(raw, minCount, roundTo);
    return {
      province,
      shownCount,
      suppressed: shownCount === null,
      label: shownCount === null ? cfg.copy.suppressedLabel : `About ${shownCount} men`
    };
  });

  return {
    allowPins: false,
    optInOnly: true,
    minProvinceCount: minCount,
    roundTo,
    nationalShownCount,
    nationalSuppressed: nationalShownCount === null,
    provinces
  };
}
