// Batch 09 (§6 Profile, part 1): the words of N27, PF-01, PF-02 and PF-06, and N27's months. Real since F3 (22 Dec 2026:
// src/lib/server/progress.ts). Review 19 Dec 2026: the Man Power points, profile-edit, phone-mode,
// low-battery, area and autoplay helpers were removed — their screens were dropped or no longer use them; only the
// area storage key stays, because the events page reads it.
import cfg from '../../config/profile-settings.v0.json';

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

/** N27: his days by month, newest month first. @param {readonly string[]} days YYYY-MM-DD, oldest first */
export function daysByMonth(days) {
  /** @type {{ id: string, name: string, days: string[] }[]} */
  const out = [];
  for (const d of days) {
    const id = d.slice(0, 7);
    if (out[0]?.id !== id) out.unshift({ id, name: new Date(id + '-01T00:00:00Z').toLocaleDateString('en-ZA', { month: 'long', year: 'numeric', timeZone: 'UTC' }), days: [] });
    out[0].days.push(d);
  }
  return out;
}
