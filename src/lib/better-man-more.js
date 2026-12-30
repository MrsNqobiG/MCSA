// Better Man, part 3 (Screens List §3: BM-18, BM-24, BM-45) and the synthetic events the Events screens read.
// Pure rules; no network call, no AI. Every event and talk in the config is SYNTHETIC demo data.
import cfg from '../../config/better-man-more.v0.json';

/**
 * @typedef {{ id: string, title: string, kind: string, province: string, area: string, date: string, cost: string, venueNote: string, checkinCode: string, summary: string }} EventItem
 */

export const BETTER_MAN_MORE = cfg;

/**
 * Events list: filter by the province he picked (no GPS) or Online.
 * @param {readonly EventItem[]} events
 * @param {{ province?: string, kind?: string }} [filters]
 */
export function filterEventsCatalogue(events, { province = 'All', kind = 'All' } = {}) {
  const items = (events ?? []).filter((e) => {
    if (province && province !== 'All' && e.province !== province && e.province !== 'National (Online)') {
      return false;
    }
    if (kind && kind !== 'All' && e.kind !== kind) return false;
    return true;
  });
  const hasFilters = Boolean((province && province !== 'All') || (kind && kind !== 'All'));
  return { items, hasFilters, usesGps: false };
}
