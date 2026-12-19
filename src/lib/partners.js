// N121 Community partners directory, N122 Partner profile: pure filtering and lookup (first drafted by Gemini, batch 02
// part 3; reviewed 19 Dec 2026). Boundary-validated filters (<=64 chars, allowlisted values), A-to-Z order (never paid
// ranking), and the "Not a health professional" label on every partner. Demo partners only: no real list exists yet.
import cfg from '../../config/partners.v0.json';

const MAX_LEN = 64;

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   category: string,
 *   offer: string,
 *   cost: string,
 *   languages: readonly string[],
 *   province: string
 * }} CommunityPartner
 */

export const PARTNERS_CONFIG = cfg;
/** @type {readonly CommunityPartner[]} */
export const DEMO_PARTNERS = cfg.demoPartners;

/**
 * @param {unknown} raw
 * @param {readonly string[]} allowed
 * @returns {string}
 */
function cleanOpt(raw, allowed) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_LEN) return '';
  return allowed.includes(trimmed) ? trimmed : '';
}

/** @param {string} value */
export function categoryLabel(value) {
  return cfg.categories.find((c) => c.value === value)?.label ?? '';
}

/**
 * Filter community partners A to Z (no paid ranking) with strict boundary validation.
 * @param {readonly CommunityPartner[]} allPartners
 * @param {{ category?: unknown, province?: unknown, language?: unknown }} [query]
 */
export function filterCommunityPartners(allPartners, query = {}) {
  const list = [...(allPartners ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const provinces = [...new Set(list.map((p) => p.province).filter(Boolean))].sort();
  const languages = [...new Set(list.flatMap((p) => p.languages).filter(Boolean))].sort();

  const category = cleanOpt(query.category, cfg.categories.map((c) => c.value));
  const province = cleanOpt(query.province, provinces);
  const language = cleanOpt(query.language, languages);

  const partners = list
    .filter((p) => (!category || p.category === category) && (!province || p.province === province) && (!language || p.languages.includes(language)))
    .map((p) => ({ ...p, notHealthProfessionalLabel: cfg.notHealthProfessionalLabel }));

  return { total: list.length, category, province, language, hasFilters: Boolean(category || province || language), provinces, languages, partners };
}

/**
 * @param {string} id
 * @param {readonly CommunityPartner[]} [list]
 * @returns {(CommunityPartner & { notHealthProfessionalLabel: string }) | null}
 */
export function partnerById(id, list = DEMO_PARTNERS) {
  const found = (list ?? []).find((p) => p.id === id);
  return found ? { ...found, notHealthProfessionalLabel: cfg.notHealthProfessionalLabel } : null;
}
