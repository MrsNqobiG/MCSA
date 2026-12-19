// Batch 05, part 1 (§2 Majita): pure domain logic for the A4 Today card type, A16 Search privacy filter (Δ071),
// MJ-23 Your week (Δ161) and the A13 Majita map's mood layer (Δ076, Δ200).
// Reviewed 19 Dec: the check-in helpers (MJ-01/02/03/22/24) were removed — the check-in path belongs to the Crisis team.
import cfg from '../../config/majita.v0.json';
import { filterBlockedItems } from './block-filter.js';
import { SA_PROVINCES } from './brotherhood-map.js';

/**
 * @typedef {{ id: string, title: string, detail: string, href: string, kind: 'step' | 'request' | 'booking' | 'mentee' }} TodayItem
 * @typedef {{
 *   id: string,
 *   title: string,
 *   subline: string,
 *   kind: 'lesson' | 'webinar' | 'directory' | 'fireside' | 'post' | 'crew' | 'dm' | 'sensitive_fireside',
 *   authorId?: string | null
 * }} SearchCandidate
 * @typedef {{ blockerId: string, blockedId: string }} BlockPair
 * @typedef {'heavy' | 'low' | 'okay' | 'steady' | 'strong'} MoodKey
 * @typedef {{ province: string, mood: MoodKey, optedOut?: boolean }} DailyCheckinSample
 */

export const MAJITA_CONFIG = cfg;

const EXCLUDED_SEARCH_KINDS = new Set(['crew', 'dm', 'sensitive_fireside']);
const VALID_MOODS = new Set(['heavy', 'low', 'okay', 'steady', 'strong']);

/**
 * A16 Search privacy & block filter (Δ071 + 12 Dec decision 6):
 * - Always skips crews, messages (DMs), and sensitive Firesides.
 * - Filters blocked authors in BOTH directions across all remaining results.
 * - Caps query at 64 characters.
 * @param {readonly SearchCandidate[]} items
 * @param {{ query?: string, viewerId?: string | null, blocks?: readonly BlockPair[] }} opts
 */
export function filterPublicSearchResults(items, { query = '', viewerId = null, blocks = [] } = {}) {
  const q = String(query ?? '').trim().slice(0, 64).toLowerCase();
  const safeScope = (items ?? []).filter((it) => it && !EXCLUDED_SEARCH_KINDS.has(it.kind));
  const unblocked = filterBlockedItems(safeScope, viewerId, blocks);
  const matches = q
    ? unblocked.filter((it) => `${it.title} ${it.subline}`.toLowerCase().includes(q))
    : unblocked;

  return {
    query: q,
    scopeNote: cfg.a16SearchScopeNote,
    results: matches
  };
}

/**
 * MJ-23 Your week (Δ161): private actions-only counts, never ranked, never shown as a decline.
 * @param {{ daysShowedUp?: number, brothersBacked?: number, stepsDone?: number }} input
 */
export function buildYourWeekSummary({ daysShowedUp = 0, brothersBacked = 0, stepsDone = 0 } = {}) {
  const days = Math.max(0, Math.floor(Number(daysShowedUp) || 0));
  const backed = Math.max(0, Math.floor(Number(brothersBacked) || 0));
  const steps = Math.max(0, Math.floor(Number(stepsDone) || 0));
  const isQuiet = days === 0 && backed === 0 && steps === 0;
  return {
    daysShowedUp: days,
    brothersBacked: backed,
    stepsDone: steps,
    isQuiet,
    note: isQuiet ? cfg.mj23.quietWeekLine : 'Every action above is real and yours alone.',
    ranked: false,
    showsDecline: false
  };
}

/**
 * Round a count >= 10 to the nearest multiple of 5; suppress anything below 10.
 * @param {number} raw
 * @returns {number | null}
 */
function roundMapTotal(raw) {
  if (raw < 10) return null;
  return Math.max(10, Math.round(raw / 5) * 5);
}

/**
 * A13 Majita map today's mood layer (Δ076, Δ200):
 * - Province-only, zero pins, alphabetical (never ranked).
 * - Excludes opted-out check-ins.
 * - National total first (>=10 rounded to 5); provinces only shown when >=10 check-ins that day.
 * @param {readonly DailyCheckinSample[]} checkins
 */
export function aggregateDailyMoodMap(checkins) {
  const validProvinces = new Set(SA_PROVINCES);
  const words = /** @type {Record<MoodKey, string>} */ (cfg.a13.moodWords);
  /** @type {Map<string, number>} */
  const byProvince = new Map(SA_PROVINCES.map((p) => [p, 0]));
  /** @type {Record<MoodKey, number>} */
  const moodCounts = { heavy: 0, low: 0, okay: 0, steady: 0, strong: 0 };
  let nationalRaw = 0;

  for (const row of checkins ?? []) {
    if (!row || row.optedOut === true) continue;
    if (!VALID_MOODS.has(row.mood)) continue;
    nationalRaw += 1;
    moodCounts[row.mood] += 1;
    if (validProvinces.has(row.province)) {
      byProvince.set(row.province, (byProvince.get(row.province) ?? 0) + 1);
    }
  }

  const nationalRounded = roundMapTotal(nationalRaw);
  const provinces = SA_PROVINCES.map((province) => {
    const raw = byProvince.get(province) ?? 0;
    const rounded = roundMapTotal(raw);
    return {
      province,
      roundedCount: rounded,
      suppressed: rounded === null,
      label: rounded === null ? 'Too few to show safely (under 10)' : `About ${rounded} check-ins`
    };
  });

  const moodBreakdown = (/** @type {MoodKey[]} */ (['strong', 'steady', 'okay', 'low', 'heavy'])).map((k) => {
    const rounded = roundMapTotal(moodCounts[k]);
    return {
      mood: k,
      word: words[k],
      roundedCount: rounded,
      label: rounded === null ? 'Under 10' : `About ${rounded}`
    };
  });

  return {
    allowPins: false,
    nationalRounded,
    provinces,
    moodBreakdown
  };
}
