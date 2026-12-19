// Pure boundary-validated filtering for the free services directory (/directory).
// Dead records are always excluded; inputs are trimmed and length-capped.

/**
 * @typedef {{ value: string | string[] | null, state?: string }} DirectoryField
 * @typedef {{
 *   id: string,
 *   organisation: string,
 *   serviceType?: string | null,
 *   status: string,
 *   fields?: Record<string, DirectoryField>,
 *   province?: string | string[],
 *   languages?: string | string[],
 *   cost?: string | null,
 *   walkInOrReferral?: string | null
 * }} DirectoryRecord
 * @typedef {{
 *   province?: string,
 *   language?: string,
 *   cost?: string,
 *   walkInOrReferral?: string,
 *   query?: string
 * }} DirectoryFilterInput
 */

/**
 * @param {DirectoryRecord} rec
 * @param {'province' | 'languages' | 'cost' | 'walkInOrReferral'} key
 * @returns {string[]}
 */
function fieldValues(rec, key) {
  const fromFields = rec.fields?.[key]?.value;
  const raw = fromFields !== undefined ? fromFields : rec[key];
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim()).filter(Boolean);
  if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
  return [];
}

/**
 * @param {unknown} v
 * @returns {string}
 */
function cleanText(v) {
  return typeof v === 'string' ? v.trim().slice(0, 64) : '';
}

/**
 * @param {DirectoryFilterInput} [filters]
 */
export function normaliseDirectoryFilters(filters = {}) {
  return {
    province: cleanText(filters.province),
    language: cleanText(filters.language),
    cost: cleanText(filters.cost),
    walkInOrReferral: cleanText(filters.walkInOrReferral),
    query: cleanText(filters.query)
  };
}

/**
 * @param {DirectoryFilterInput} [filters]
 * @returns {boolean}
 */
export function hasActiveDirectoryFilters(filters = {}) {
  const f = normaliseDirectoryFilters(filters);
  return Boolean(f.province || f.language || f.cost || f.walkInOrReferral || f.query);
}

export function clearDirectoryFilters() {
  return { province: '', language: '', cost: '', walkInOrReferral: '', query: '' };
}

/**
 * Filter live directory records by province, language, cost, walk-in/referral, and text query.
 * @param {readonly DirectoryRecord[]} records
 * @param {DirectoryFilterInput} [filters]
 */
export function filterDirectoryRecords(records, filters = {}) {
  const f = normaliseDirectoryFilters(filters);
  const needle = f.query.toLowerCase();
  const live = (records ?? []).filter((r) => r && r.status !== 'dead');

  const items = live.filter((r) => {
    if (f.province && !fieldValues(r, 'province').includes(f.province)) return false;
    if (f.language && !fieldValues(r, 'languages').includes(f.language)) return false;
    if (f.cost && !fieldValues(r, 'cost').includes(f.cost)) return false;
    if (f.walkInOrReferral && !fieldValues(r, 'walkInOrReferral').includes(f.walkInOrReferral)) return false;
    if (needle) {
      const hay = [
        r.organisation ?? '',
        r.serviceType ?? '',
        ...fieldValues(r, 'province'),
        ...fieldValues(r, 'languages'),
        ...fieldValues(r, 'cost')
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const activeCount = [f.province, f.language, f.cost, f.walkInOrReferral, f.query].filter(Boolean).length;
  return {
    filters: f,
    items,
    totalLive: live.length,
    activeCount,
    hasFilters: activeCount > 0
  };
}

/**
 * Build sorted unique option lists for directory filter pickers.
 * @param {readonly DirectoryRecord[]} records
 */
export function directoryFilterOptions(records) {
  const live = (records ?? []).filter((r) => r && r.status !== 'dead');
  const uniq = (/** @type {'province' | 'languages' | 'cost' | 'walkInOrReferral'} */ k) =>
    [...new Set(live.flatMap((r) => fieldValues(r, k)))].sort();
  return {
    provinces: uniq('province'),
    languages: uniq('languages'),
    costs: uniq('cost'),
    walkInOrReferral: uniq('walkInOrReferral')
  };
}
