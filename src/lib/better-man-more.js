// Better Man, part 3 (Screens List §3: BM-18, BM-24, BM-45) and the synthetic events and link-ups the Events screens read.
// Pure rules; no network call, no AI. Every event, link-up and talk in the config is SYNTHETIC demo data.
import cfg from '../../config/better-man-more.v0.json';
import { categories } from '../../config/lexicon.v2.json';
import { presortWith } from './lexicon.js';

/**
 * @typedef {{ id: string, title: string, kind: string, province: string, area: string, date: string, cost: string, venueNote: string, checkinCode: string, summary: string }} EventItem
 */

export const BETTER_MAN_MORE = cfg;

/** the same ⟦CLINICIAN-UNSIGNED⟧ pre-sort as the composer and journal: it only chooses whether to show HIM a help line */
const heavy = (/** @type {string} */ text) => presortWith(/** @type {any} */ ({ categories }), text).categories.length > 0;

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

/**
 * A proposed informal crew link-up: a public venue is required, a guide or moderator approves it.
 * @param {{ venue: unknown, when: unknown, note?: unknown, isPublicVenue: boolean }} input
 */
export function validateLinkupProposal({ venue, when, note = '', isPublicVenue }) {
  const cleanVenue = typeof venue === 'string' ? venue.trim() : '';
  const cleanWhen = typeof when === 'string' ? when.trim() : '';
  const cleanNote = typeof note === 'string' ? note.trim() : '';
  if (!isPublicVenue) return { ok: false, reason: 'public_venue_required' };
  if (cleanVenue.length < 4 || cleanVenue.length > 120) return { ok: false, reason: 'bad_venue' };
  if (cleanWhen.length < 4 || cleanWhen.length > 80) return { ok: false, reason: 'bad_when' };
  if (cleanNote.length > 240) return { ok: false, reason: 'note_too_long' };
  return {
    ok: true,
    venue: cleanVenue,
    when: cleanWhen,
    note: cleanNote,
    requiresGuideApproval: true,
    usesGps: false,
    heavyWords: heavy(`${cleanVenue} ${cleanNote}`)
  };
}
