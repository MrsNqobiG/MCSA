// Batch 07, part 1 (MJ-17, N97, N102, N103, N86, N87, MJ-18, MJ-19): pure domain helpers.
// Zero side effects, zero network calls, zero AI, strict boundary validation.
import cfg from '../../config/crews-community.v0.json';
import { hasHeavyWordsInText } from './onboarding-part2.js';

/**
 * @typedef {'crew' | 'wall'} WinAudience
 * @typedef {'private' | 'profile' | 'wins_wall'} ShoutoutVisibility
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

const ALLOWED_WIN_THEMES = new Set(cfg.mj17.themes);
const ALLOWED_WIN_STICKERS = new Set(cfg.mj17.stickers);
const ALLOWED_SHOUTOUT_REASONS = new Set(cfg.n102.reasons);
const CREW_CODE_RE = /^[A-Z0-9-]{4,24}$/;

/**
 * MJ-17: default audience is his crew when he belongs to one, else the Wins wall (Δ078).
 * @param {boolean} hasCrew
 * @returns {WinAudience}
 */
export function defaultWinAudience(hasCrew) {
  return hasCrew ? 'crew' : 'wall';
}

/**
 * MJ-17: validate a win post at the boundary. No Man Power awarded for posts.
 * @param {{
 *   text: unknown,
 *   theme?: unknown,
 *   audience?: unknown,
 *   hasCrew?: boolean,
 *   othersCanTry?: boolean,
 *   sticker?: unknown
 * }} input
 */
export function validateWinPost({
  text,
  theme = '',
  audience = '',
  hasCrew = true,
  othersCanTry = false,
  sticker = ''
}) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) return { ok: /** @type {const} */ (false), reason: 'empty' };
  if (clean.length > 280) return { ok: /** @type {const} */ (false), reason: 'too_long' };

  const cleanTheme =
    typeof theme === 'string' && ALLOWED_WIN_THEMES.has(theme) ? theme : cfg.mj17.themes[0];
  const cleanAudience =
    audience === 'crew' || audience === 'wall' ? audience : defaultWinAudience(Boolean(hasCrew));
  const cleanSticker =
    typeof sticker === 'string' && ALLOWED_WIN_STICKERS.has(sticker) ? sticker : '';

  return {
    ok: /** @type {const} */ (true),
    text: clean,
    theme: cleanTheme,
    audience: cleanAudience,
    othersCanTry: othersCanTry === true,
    sticker: cleanSticker,
    heavyWords: hasHeavyWordsInText(clean),
    awardsManPower: false
  };
}

/**
 * N97: validate a "Pass it down" question at the boundary.
 * @param {unknown} raw
 */
export function validatePassItDownQuestion(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (clean.length < 8) return { ok: /** @type {const} */ (false), reason: 'too_short' };
  if (clean.length > 280) return { ok: /** @type {const} */ (false), reason: 'too_long' };
  return {
    ok: /** @type {const} */ (true),
    question: clean,
    heavyWords: hasHeavyWordsInText(clean),
    showsHelpfulCount: false,
    ranksGivers: false
  };
}

/**
 * N97: validate a "Pass it down" answer at the boundary.
 * @param {unknown} raw
 */
export function validatePassItDownAnswer(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (clean.length < 4) return { ok: /** @type {const} */ (false), reason: 'too_short' };
  if (clean.length > 800) return { ok: /** @type {const} */ (false), reason: 'too_long' };
  return {
    ok: /** @type {const} */ (true),
    body: clean,
    heavyWords: hasHeavyWordsInText(clean)
  };
}

/**
 * N97 (Δ123): marking an answer helpful by the person helped earns its giver Man Power (once a day).
 * No counts are shown and givers are never ranked.
 * @param {{ isAsker: boolean, alreadyMarked?: boolean }} ctx
 */
export function markAnswerHelpful({ isAsker, alreadyMarked = false }) {
  if (!isAsker) return { ok: /** @type {const} */ (false), reason: 'only_person_helped_marks_helpful' };
  if (alreadyMarked) return { ok: /** @type {const} */ (true), earnsManPowerForGiver: false, showsHelpfulCount: false };
  return { ok: /** @type {const} */ (true), earnsManPowerForGiver: true, showsHelpfulCount: false };
}

/**
 * N102: validate a shoutout. Pros NEVER receive shoutouts; reason chip is optional and never pre-picked (Δ083).
 * @param {{
 *   recipientHandle: unknown,
 *   recipientRole?: unknown,
 *   line: unknown,
 *   reason?: unknown,
 *   dailyCapReached?: boolean
 * }} input
 */
export function validateShoutout({
  recipientHandle,
  recipientRole = 'member',
  line,
  reason = '',
  dailyCapReached = false
}) {
  if (recipientRole === 'pro' || recipientRole === 'expert') {
    return { ok: /** @type {const} */ (false), reason: 'pros_no_shoutouts' };
  }
  if (dailyCapReached) {
    return { ok: /** @type {const} */ (false), reason: 'daily_cap_reached' };
  }
  const cleanHandle = typeof recipientHandle === 'string' ? recipientHandle.trim().slice(0, 24) : '';
  if (!cleanHandle) return { ok: /** @type {const} */ (false), reason: 'recipient_required' };
  const cleanLine = typeof line === 'string' ? line.trim() : '';
  if (!cleanLine) return { ok: /** @type {const} */ (false), reason: 'empty' };
  if (cleanLine.length > 200) return { ok: /** @type {const} */ (false), reason: 'too_long' };
  const cleanReason =
    typeof reason === 'string' && ALLOWED_SHOUTOUT_REASONS.has(reason) ? reason : '';

  return {
    ok: /** @type {const} */ (true),
    recipientHandle: cleanHandle,
    line: cleanLine,
    reason: cleanReason,
    heavyWords: hasHeavyWordsInText(cleanLine),
    deliveredPrivatelyFirst: true,
    awardsManPowerToGiver: false,
    awardsManPowerToReceiver: true
  };
}

/**
 * N103: resolve shoutout visibility (private by default, zero counts, zero rankings).
 * @param {unknown} raw
 * @returns {{ visibility: ShoutoutVisibility, showsCounts: false, ranksGivers: false }}
 */
export function resolveShoutoutVisibility(raw) {
  const v =
    raw === 'profile' || raw === 'wins_wall'
      ? /** @type {ShoutoutVisibility} */ (raw)
      : 'private';
  return { visibility: v, showsCounts: false, ranksGivers: false };
}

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
