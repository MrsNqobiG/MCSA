// Batch 05, part 2 (N7, MJ-04, MJ-25..MJ-29): pure domain logic for Fireside requests and Fireside challenges
// (Δ125, Δ138, Δ145, Δ175). Reviewed 19 Dec: the MJ-05 draft sorter was removed — on the phone it decided to hold or
// reroute a post, which the server's lexicon pre-sort and the human queue own (CLAUDE.md §2; Crisis team).
import cfg from '../../config/firesides-challenges.v0.json';
import i18nCfg from '../../config/i18n.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   wins: number,
 *   draws: number,
 *   losses: number,
 *   sensitive: boolean
 * }} ChallengeFireside
 * @typedef {{ id: string, name: string, blurb: string }} ChallengeTheme
 */

export const FIRESIDES_CHALLENGES_CONFIG = cfg;

const VALID_LANGUAGES = new Set(i18nCfg.locales.map((l) => (l.id === 'EN' ? 'English' : l.id)));
const DIAGNOSIS_WORDS = cfg.n7.blockedDiagnosisWords.map((w) => w.toLowerCase());

/**
 * Validate a N7 "Start a Fireside" request at the boundary (Δ077, Δ138).
 * Enforces life-and-interest names only (no clinical/diagnosis words).
 * @param {{ name: unknown, purpose: unknown, language: unknown }} input
 * @returns {
 *   | { ok: true, name: string, purpose: string, language: string }
 *   | { ok: false, reason: 'name_invalid' | 'diagnosis_name' | 'purpose_invalid' | 'language_invalid' }
 * }
 */
export function validateFiresideRequest({ name, purpose, language }) {
  const cleanName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (cleanName.length < 3 || cleanName.length > 40 || !/^[A-Za-z0-9 '&-]+$/.test(cleanName)) {
    return { ok: false, reason: 'name_invalid' };
  }
  const lowName = cleanName.toLowerCase();
  if (DIAGNOSIS_WORDS.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lowName))) {
    return { ok: false, reason: 'diagnosis_name' };
  }

  const cleanPurpose = typeof purpose === 'string' ? purpose.trim() : '';
  if (cleanPurpose.length < 10 || cleanPurpose.length > 280) {
    return { ok: false, reason: 'purpose_invalid' };
  }

  const cleanLang = typeof language === 'string' ? language.trim() : '';
  if (!VALID_LANGUAGES.has(cleanLang)) {
    return { ok: false, reason: 'language_invalid' };
  }

  return { ok: true, name: cleanName, purpose: cleanPurpose, language: cleanLang };
}

/**
 * Filter qualifying challenge rivals (MJ-25):
 * - Excludes sensitive/private Firesides completely (Δ125).
 * - Excludes the caller's own Fireside.
 * - Never includes Man Power totals.
 * @param {readonly ChallengeFireside[]} firesides
 * @param {string} myFiresideId
 * @returns {Array<{ id: string, name: string, record: string }>}
 */
export function eligibleChallengeRivals(firesides, myFiresideId) {
  return (firesides ?? [])
    .filter((f) => f && f.sensitive !== true && f.id !== myFiresideId)
    .map((f) => ({
      id: f.id,
      name: f.name,
      record: `${f.wins}W · ${f.draws}D · ${f.losses}L`
    }));
}

/**
 * Deterministically draw a story-only challenge theme (soccer, rugby, or braai-off).
 * @param {number} [seed]
 * @returns {ChallengeTheme}
 */
export function drawChallengeTheme(seed = 0) {
  const list = cfg.challenges.themes;
  const idx = Math.abs(Math.floor(Number(seed) || 0)) % list.length;
  return list[idx];
}

/**
 * Validate MJ-27 Play / Cheer selection (Δ125, Δ175):
 * - Single-side member: plays or cheers one side only.
 * - Dual-membership man (in both Firesides): may play one side and optionally cheer the other,
 *   or play/cheer one side only. Never plays both; never plays and cheers the same side.
 * @param {{
 *   inBoth: boolean,
 *   sideAId: string,
 *   sideBId: string,
 *   playSide?: string | null,
 *   cheerSide?: string | null
 * }} input
 */
export function resolveDualFiresideChoice({ inBoth, sideAId, sideBId, playSide = null, cheerSide = null }) {
  const validSides = new Set([sideAId, sideBId]);
  const play = playSide && validSides.has(playSide) ? playSide : null;
  const cheer = cheerSide && validSides.has(cheerSide) ? cheerSide : null;

  if (!play && !cheer) return { ok: false, reason: 'pick_at_least_one' };
  if (play && cheer && play === cheer) return { ok: false, reason: 'same_side_play_and_cheer' };
  if (!inBoth && play && cheer) return { ok: false, reason: 'dual_membership_required' };

  return {
    ok: true,
    playSide: play,
    cheerSide: cheer,
    playWeight: play ? 1 : 0,
    cheerWeight: cheer ? 0.5 : 0
  };
}

/**
 * Compute Fireside challenge outcome using Δ175 weighted scoring:
 *   score = sum(players' lifetime Man Power) + 0.5 * sum(supporters' lifetime Man Power)
 * Returns ONLY the outcome ('win_a' | 'win_b' | 'draw') — NEVER exposes numeric scores or individual totals.
 * @param {{
 *   playersA: readonly number[],
 *   supportersA: readonly number[],
 *   playersB: readonly number[],
 *   supportersB: readonly number[]
 * }} input
 * @returns {{ outcome: 'win_a' | 'win_b' | 'draw', exposesNumbers: false, pointsLost: 0 }}
 */
export function computeChallengeOutcome({ playersA, supportersA, playersB, supportersB }) {
  const sum = (/** @type {readonly number[]} */ xs) =>
    (xs ?? []).reduce((acc, v) => acc + (Number.isFinite(v) && v > 0 ? v : 0), 0);

  const scoreA = sum(playersA) + 0.5 * sum(supportersA);
  const scoreB = sum(playersB) + 0.5 * sum(supportersB);

  const outcome = scoreA > scoreB ? 'win_a' : scoreB > scoreA ? 'win_b' : 'draw';
  return { outcome, exposesNumbers: false, pointsLost: 0 };
}
