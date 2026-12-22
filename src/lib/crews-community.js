// Batch 07, part 1 (N86, N87, MJ-18, MJ-19): pure domain helpers, and the words of MJ-17, N97, N102, N103 (real since F2:
// src/lib/server/walls.ts and shoutouts.ts).
// Zero side effects, zero network calls, zero AI, strict boundary validation.
import cfg from '../../config/crews-community.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   themeId: string,
 *   themeLabel: string,
 *   language: string,
 *   time: string,
 *   province: string,
 *   guideType: string,
 *   guideHandle: string,
 *   sensitive: boolean,
 *   code: string,
 *   full: boolean
 * }} DemoCrew
 */

export const CREWS_COMMUNITY = cfg;
/** @type {readonly DemoCrew[]} */
export const DEMO_CREWS = /** @type {DemoCrew[]} */ (cfg.crews.demoCrews);

const CREW_CODE_RE = /^[A-Z0-9-]{4,24}$/;

/**
 * N87: rule-based crew match strictly on theme, language, weekly time, and optional province (zero profiling).
 * On no match, returns Δ084 wait-list line + open crews to browse + Start one link.
 * @param {readonly DemoCrew[]} crews
 * @param {{ themeId?: string, language?: string, time?: string, province?: string }} prefs
 */
export function matchOpenCrew(crews, { themeId = '', language = '', time = '', province = '' } = {}) {
  const open = (crews ?? []).filter((c) => c && !c.full);
  const exact = open.find(
    (c) =>
      (!themeId || c.themeId === themeId) &&
      (!language || c.language === language) &&
      (!time || c.time === time) &&
      (!province || c.province === province)
  );
  if (exact) {
    return { matched: exact, waitlisted: false, waitlistLine: '', openAlternatives: open.filter((c) => c.id !== exact.id) };
  }
  const byThemeAndLang = open.find(
    (c) => (!themeId || c.themeId === themeId) && (!language || c.language === language)
  );
  if (byThemeAndLang) {
    return {
      matched: byThemeAndLang,
      waitlisted: false,
      waitlistLine: '',
      openAlternatives: open.filter((c) => c.id !== byThemeAndLang.id)
    };
  }
  return {
    matched: null,
    waitlisted: true,
    waitlistLine: cfg.crews.noMatchLine,
    openAlternatives: open
  };
}

/**
 * MJ-18: look up a crew by invite code without revealing who shared the code or member counts.
 * @param {readonly DemoCrew[]} crews
 * @param {unknown} rawCode
 */
export function lookupCrewByCode(crews, rawCode) {
  if (typeof rawCode !== 'string') return { ok: /** @type {const} */ (false), reason: 'invalid_code', crew: null };
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!CREW_CODE_RE.test(code)) return { ok: /** @type {const} */ (false), reason: 'invalid_code', crew: null };
  const found = (crews ?? []).find((c) => c && c.code.toUpperCase() === code) ?? null;
  if (!found) return { ok: /** @type {const} */ (false), reason: 'not_found', crew: null };
  if (found.full) return { ok: /** @type {const} */ (false), reason: 'crew_full', crew: null };
  return {
    ok: /** @type {const} */ (true),
    reason: null,
    crew: found,
    revealsSharer: false,
    showsMemberCount: false
  };
}

/**
 * MJ-19: validate joining a crew via charter agreement.
 * Welcome card shows inside the crew ONLY if he chose to share it (Δ067).
 * @param {{ crewId: unknown, agreed: boolean, sharedWelcomeCard?: boolean }} input
 */
export function validateCharterJoin({ crewId, agreed, sharedWelcomeCard = false }) {
  const cleanId = typeof crewId === 'string' ? crewId.trim() : '';
  if (!cleanId) return { ok: /** @type {const} */ (false), reason: 'crew_required' };
  if (agreed !== true) return { ok: /** @type {const} */ (false), reason: 'charter_required' };
  return {
    ok: /** @type {const} */ (true),
    crewId: cleanId,
    showsWelcomeCardInCrew: sharedWelcomeCard === true,
    enforcesCharterBySoftware: false
  };
}
