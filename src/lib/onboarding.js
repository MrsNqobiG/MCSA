// §1 First visit (welcome & onboarding): pure domain logic and boundary validation (Gemini batch 03, reviewed 19 Dec).
// No side effects, no storage writes, no helpline numbers, strict open-redirect protection.
import cfg from '../../config/onboarding.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   speaker: string,
 *   role: string,
 *   length: string,
 *   audioMb: number,
 *   videoMb: number,
 *   summary: string,
 *   transcript: readonly string[]
 * }} WebinarItem
 */

export const ONBOARDING_CONFIG = cfg;
/** @type {readonly WebinarItem[]} */
export const DEMO_WEBINARS = /** @type {WebinarItem[]} */ (cfg.n5.demoWebinars);

/**
 * Allowlist safe internal relative return paths (OWASP ASVS V5.1.5 — prevents open redirects).
 * Rejects protocol-relative URLs (`//evil.example`), absolute URLs, backslashes, and control chars.
 * @param {unknown} raw
 * @param {string} [fallback]
 * @returns {string}
 */
export function validateReturnTarget(raw, fallback = '/welcome/story') {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /[\\\s\x00-\x1f]/.test(trimmed)) {
    return fallback;
  }
  if (!/^\/[a-z0-9/_-]*(\?[a-z0-9=&_-]*)?$/i.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

/**
 * Deterministic 18+ gate decision (ON-27).
 * Under-18 ALWAYS routes to ON-07 (`/welcome/under-18`) with `persisted: false` — nothing stored.
 * @param {'18_plus' | 'under_18'} choice
 * @param {string | null | undefined} [nextTarget]
 * @returns {{ allowed: boolean, nextHref: string, persisted: false }}
 */
export function resolveAgeChoice(choice, nextTarget) {
  if (choice !== '18_plus') {
    return { allowed: false, nextHref: '/welcome/under-18', persisted: false };
  }
  const safeNext = validateReturnTarget(nextTarget, '/welcome/story');
  const sep = safeNext.includes('?') ? '&' : '?';
  const nextHref = safeNext.startsWith('/webinars') ? `${safeNext}${sep}confirmed18=1` : safeNext;
  return { allowed: true, nextHref, persisted: false };
}

/**
 * Format mobile data cost in MB cleanly for prepaid-data transparency.
 * @param {number} mb
 * @returns {string}
 */
export function formatDataMb(mb) {
  const n = Number(mb);
  if (!Number.isFinite(n) || n <= 0) return '0 MB';
  return `${n.toFixed(1)} MB`;
}

/**
 * Filter webinars cleanly for offline / downloaded-only mode (N5).
 * @param {readonly WebinarItem[]} list
 * @param {{ onlySaved?: boolean, savedIds?: readonly string[] }} [opts]
 * @returns {WebinarItem[]}
 */
export function filterWebinars(list, { onlySaved = false, savedIds = [] } = {}) {
  if (!onlySaved) return [...(list ?? [])];
  const set = new Set(savedIds ?? []);
  return (list ?? []).filter((w) => set.has(w.id));
}
