// Better Man, tools and solo challenges (Screens List §3: BM-35..BM-39, N94, N95; Coping Toolkit spec §2, §2b).
// Pure rules; no network call, no AI, nothing decides anything about his safety. Tools earn no Man Power (Δ053).
import cfg from '../../config/better-man-tools.v0.json';

/** @typedef {(typeof cfg.tools)[number]} Tool */
/** @typedef {(typeof cfg.soloChallenges)[number]} SoloChallenge */
/** @typedef {'Yes' | 'A bit' | 'Not really'} HelpRating */

export const BETTER_MAN_TOOLS = cfg;
/** N95 progress, per challenge: only a day count and active/left (no health content: the alcohol challenge is not offered) */
export const SOLO_CHALLENGE_KEY = 'mcsa.solo-challenge.v1';
export const HELP_RATINGS = /** @type {const} */ (['Yes', 'A bit', 'Not really']);
export const TOOL_MINUTES = /** @type {const} */ ([1, 2, 5]); // BM-36: 2 by default (Δ058)

/** @param {unknown} id @returns {Tool | null} */
export function toolById(id) {
  return cfg.tools.find((t) => t.id === id) ?? null;
}

/** The tool's own page: the breathing tools use the existing calm shell (/tools/…); the rest a step card here. @param {Tool} t */
export function toolHref(t) {
  return t.player || `/better-man/tools/${encodeURIComponent(t.id)}`;
}

/** BM-35: tools grouped by need, in config order. @returns {{ need: string, tools: Tool[] }[]} */
export function toolsByNeed() {
  /** @type {Map<string, Tool[]>} */
  const groups = new Map();
  for (const t of cfg.tools) groups.set(t.needGroup, [...(groups.get(t.needGroup) ?? []), t]);
  return [...groups].map(([need, tools]) => ({ need, tools }));
}

/** Only links to a real web page leave the app (http/https), never anything else. @param {string} url */
export const isSafeSourceUrl = (url) => /^https?:\/\/[^\s]+$/i.test(String(url ?? ''));

/**
 * BM-38 (spec §2b): what follows the three short questions.
 * - Opened from the heavy-day card or the help path: Help options only, never a booking (Δ054).
 * - "Not really": offer a pro, with "Not now" as prominent as "Book".
 * The other two triggers in the spec (a low "how do you feel now" and frequent use this week) have OPEN thresholds, so
 * they are not built: no number is invented here.
 * @param {{ helped: HelpRating | '', fromHeavy?: boolean }} input
 * @returns {'help_options' | 'pro_offer' | 'done'}
 */
export function afterToolNext({ helped, fromHeavy = false }) {
  if (fromHeavy) return 'help_options';
  return helped === 'Not really' ? 'pro_offer' : 'done';
}

/** @param {unknown} id @returns {SoloChallenge | null} */
export function challengeById(id) {
  return cfg.soloChallenges.find((c) => c.id === id) ?? null;
}

/** @typedef {{ status: 'active' | 'left', days: number, lastDay: string }} ChallengeState */

/**
 * N95: a solo challenge answer. No ranking, no winner; Not today changes nothing; leaving is silent and keeps his days.
 * "Done" counts once per calendar day (today = his phone's YYYY-MM-DD, goals.js dayOf).
 * @param {ChallengeState} state
 * @param {'done' | 'not_today' | 'leave' | 'resume'} action
 * @param {string} today
 * @returns {ChallengeState}
 */
export function soloChallengeStep(state, action, today) {
  const s = { status: state.status === 'left' ? /** @type {const} */ ('left') : /** @type {const} */ ('active'), days: Math.max(0, Math.floor(Number(state.days) || 0)), lastDay: String(state.lastDay ?? '') };
  if (action === 'leave') return { ...s, status: 'left' };
  if (action === 'resume') return { ...s, status: 'active' };
  if (s.status === 'left' || action !== 'done' || s.lastDay === today) return s;
  return { status: 'active', days: s.days + 1, lastDay: today };
}

/** Read a stored N95 state defensively (anything odd starts fresh). @param {string | null} raw @returns {ChallengeState} */
export function parseChallengeState(raw) {
  try {
    const d = JSON.parse(String(raw ?? ''));
    return {
      status: d?.status === 'left' ? 'left' : 'active',
      days: Math.max(0, Math.floor(Number(d?.days) || 0)),
      lastDay: typeof d?.lastDay === 'string' ? d.lastDay : ''
    };
  } catch {
    return { status: 'active', days: 0, lastDay: '' };
  }
}
