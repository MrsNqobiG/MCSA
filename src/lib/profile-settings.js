// Batch 09 (§6 Profile, part 1): pure helpers for N27 (days you showed up), PF-01 (how others see me) and PF-06
// (milestones). Zero network calls, zero AI. Review 19 Dec 2026: the Man Power points, profile-edit, phone-mode,
// low-battery, area and autoplay helpers were removed — their screens were dropped or no longer use them; only the
// area storage key stays, because the events page reads it.
import cfg from '../../config/profile-settings.v0.json';

/**
 * @typedef {'anyone' | 'crew_mate'} PreviewAudience
 * @typedef {{ id: string, title: string, date: string, reached: boolean, fromHelp?: boolean }} RawMilestone
 */

export const PROFILE_SETTINGS = cfg;
export const AREA_STORAGE_KEY = 'mcsa.area-near-you.v1';
export const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];

/** ST-25: the province he picked, from what this phone kept; '' for nothing, junk or an unknown name. @param {string | null} raw */
export function areaFromStorage(raw) {
  try {
    const p = JSON.parse(raw ?? '')?.province;
    return PROVINCES.includes(p) ? p : '';
  } catch {
    return '';
  }
}

/**
 * N27: a no-loss "days you showed up" summary. Gaps are never marked as failures; the total only grows.
 * @param {readonly string[]} isoDates
 */
export function buildDaysShowedUpSummary(isoDates) {
  const uniqueDays = [...new Set((isoDates ?? []).filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  return { totalDays: uniqueDays.length, days: uniqueDays, isEmpty: uniqueDays.length === 0 };
}

/**
 * PF-01: what another man sees of a profile, for 'anyone' or a 'crew_mate'.
 * Plans, bookings, check-ins, the journal and sensitive crews are never in the list.
 * @param {{
 *   audience?: PreviewAudience,
 *   handle: string,
 *   bio?: string,
 *   province?: string,
 *   languages?: readonly string[],
 *   showFiresides?: boolean,
 *   openFiresides?: readonly string[],
 *   strivingVisibility?: 'nobody' | 'crews' | 'everyone',
 *   strivingPicks?: readonly string[]
 * }} profile
 */
export function buildPublicProfilePreview({
  audience = 'anyone',
  handle,
  bio = '',
  province = '',
  languages = [],
  showFiresides = false,
  openFiresides = [],
  strivingVisibility = 'nobody',
  strivingPicks = []
}) {
  /** @type {Array<{ label: string, value: string, why: string }>} */
  const visible = [{ label: 'Handle', value: `@${String(handle ?? '').trim()}`, why: 'Shown everywhere instead of your real name.' }];
  if (bio.trim()) visible.push({ label: 'Short bio', value: bio.trim(), why: 'You wrote this on your profile.' });
  if (province.trim()) visible.push({ label: 'Province', value: province.trim(), why: 'Province level only — never closer.' });
  if (languages.length > 0) visible.push({ label: 'Languages', value: languages.join(', '), why: 'Helps brothers find shared-language Firesides and crews.' });
  if (showFiresides && openFiresides.length > 0) {
    visible.push({ label: 'Open Firesides', value: openFiresides.join(', '), why: 'You turned "Show my Firesides" on. Sensitive Firesides never appear here.' });
  }
  const canSeeStriving =
    strivingPicks.length > 0 && (strivingVisibility === 'everyone' || (strivingVisibility === 'crews' && audience === 'crew_mate'));
  if (canSeeStriving) {
    visible.push({
      label: 'Working towards',
      value: strivingPicks.join(', '),
      why: strivingVisibility === 'everyone' ? 'You set your striving picks to "Everyone on my profile".' : 'You set your striving picks to "My crews only".'
    });
  }
  return { audience, visibleItems: visible };
}

/**
 * PF-06: only milestones he has reached, and never one that came from using help.
 * @param {readonly RawMilestone[]} list
 */
export function filterReachedMilestones(list) {
  return (list ?? []).filter((m) => m && m.reached === true && m.fromHelp !== true);
}
