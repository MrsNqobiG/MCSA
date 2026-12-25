// Batch 07, part 2 (N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, MJ-21): pure domain logic for
// starting a crew, crew page, shared crew goals (Δ131), huddles (Δ086, Δ145), monthly huddle awards
// (Δ184, Δ185), crew merges, and silent leaving. Zero network calls, zero AI, strict boundary checks.
import { CREWS_COMMUNITY } from './crews-community.js';
import { hasHeavyWordsInText } from './onboarding-part2.js';

/**
 * @typedef {'rotating_with_grootman_backup' | 'grootman_led' | 'self_run'} GuideChoice
 * @typedef {{ handle: string, done: boolean, doneAt?: string }} GoalMemberTick
 * @typedef {{ handle: string, award: string }} AssignedAward
 */


export const GUIDE_CHOICES = Object.freeze([
  {
    id: 'rotating_with_grootman_backup',
    label: 'Trained member rotating, with a grootman as backup (default)'
  },
  {
    id: 'grootman_led',
    label: 'Always guided by a grootman'
  },
  {
    id: 'self_run',
    label: 'Self-run by the crew (approved by a moderator)'
  }
]);

export const FULL_CREW_STICKERS = Object.freeze([
  'I hear you',
  "I'm with you",
  'Respect',
  'Stay standing',
  'Celebrate',
  'Light',
  'Thinking of you'
]);

export const GENTLE_CREW_STICKERS = Object.freeze([
  'I hear you',
  "I'm with you",
  'Respect',
  'Stay standing',
  'Thinking of you'
]);

export const REVIEWED_AWARD_POOL = Object.freeze([
  'Most likely to check in quietly when it counts',
  'Most likely to keep his word all week',
  'Most likely to bring calm to a heated room',
  'Most likely to turn up early for the huddle',
  'Most likely to share a practical plan that works',
  'Most likely to make the crew laugh after a heavy week'
]);

export const HUDDLE_OPENING_QUESTIONS = Object.freeze([
  'How was your week, honestly?',
  'What is one small win you are carrying in?',
  'What is your next small step before next week?'
]);

const VALID_GUIDE_IDS = new Set(GUIDE_CHOICES.map((g) => g.id));
const VALID_THEME_IDS = new Set(CREWS_COMMUNITY.crews.themes.map((t) => t.id));
const VALID_LANGUAGES = new Set(CREWS_COMMUNITY.crews.languages);
const VALID_TIMES = new Set(CREWS_COMMUNITY.crews.times);

/**
 * N88: validate a "Start a crew" request (Δ006, Δ084, Δ085).
 * Default guide model is a trained member rotating with a grootman as backup.
 * @param {{
 *   name: unknown,
 *   themeId?: unknown,
 *   language?: unknown,
 *   time?: unknown,
 *   charter?: unknown,
 *   guideChoice?: unknown
 * }} input
 */
export function validateStartCrewRequest({
  name,
  themeId = 'fatherhood',
  language = 'English',
  time = CREWS_COMMUNITY.crews.times[0],
  charter = '',
  guideChoice = 'rotating_with_grootman_backup'
}) {
  const cleanName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (cleanName.length < 3 || cleanName.length > 40 || !/^[A-Za-z0-9 '&-]+$/.test(cleanName)) {
    return { ok: /** @type {const} */ (false), reason: 'name_invalid' };
  }
  const cleanTheme =
    typeof themeId === 'string' && VALID_THEME_IDS.has(themeId) ? themeId : 'fatherhood';
  const cleanLang =
    typeof language === 'string' && VALID_LANGUAGES.has(language) ? language : 'English';
  const cleanTime =
    typeof time === 'string' && VALID_TIMES.has(time) ? time : CREWS_COMMUNITY.crews.times[0];
  const cleanCharter = typeof charter === 'string' ? charter.trim().slice(0, 600) : '';
  if (cleanCharter.length < 10) return { ok: /** @type {const} */ (false), reason: 'charter_too_short' };
  const cleanGuide =
    typeof guideChoice === 'string' && VALID_GUIDE_IDS.has(guideChoice)
      ? /** @type {GuideChoice} */ (guideChoice)
      : 'rotating_with_grootman_backup';

  return {
    ok: /** @type {const} */ (true),
    name: cleanName,
    themeId: cleanTheme,
    language: cleanLang,
    time: cleanTime,
    charter: cleanCharter,
    guideChoice: cleanGuide,
    requiresApproval: true,
    invitesUnlockOnlySharedActions: true
  };
}

/**
 * N89: return allowed sticker set for a crew (gentle-only in sensitive crews) and validate chat messages.
 * @param {{ body: unknown, sensitive?: boolean }} input
 */
export function validateCrewChatMessage({ body, sensitive = false }) {
  const clean = typeof body === 'string' ? body.trim() : '';
  if (!clean) return { ok: /** @type {const} */ (false), reason: 'empty' };
  if (clean.length > 1000) return { ok: /** @type {const} */ (false), reason: 'too_long' };
  return {
    ok: /** @type {const} */ (true),
    body: clean,
    heavyWords: hasHeavyWordsInText(clean),
    ralliesAllowed: false,
    allowedStickers: sensitive ? GENTLE_CREW_STICKERS : FULL_CREW_STICKERS
  };
}

/**
 * MJ-33 (Δ131): shared crew goal shows ONLY "done" ticks — NEVER "not yet", NEVER a winner, NEVER Man Power.
 * @param {readonly GoalMemberTick[]} ticks
 */
export function filterCrewGoalDoneTicks(ticks) {
  const doneOnly = (ticks ?? [])
    .filter((t) => t && t.done === true && typeof t.handle === 'string' && t.handle.trim())
    .map((t) => ({ handle: t.handle.trim(), doneAt: t.doneAt ?? 'This week' }));
  return {
    doneMembers: doneOnly,
    showsNotYet: false,
    hasWinner: false,
    awardsManPower: false
  };
}

/**
 * N90 (Δ086, Δ145): resolve who opens today's huddle in advance so a crew is never stranded when a guide is away.
 * Showing up counts toward Man Power after 15 minutes present (if Man Power is switched on).
 * @param {{
 *   guideHandle: string,
 *   backupHandle: string,
 *   nextRotaHandle: string,
 *   guideAbsent?: boolean,
 *   backupAbsent?: boolean
 * }} input
 */
export function resolveHuddleOpener({
  guideHandle,
  backupHandle,
  nextRotaHandle,
  guideAbsent = false,
  backupAbsent = false
}) {
  if (!guideAbsent) {
    return {
      openerHandle: guideHandle,
      openerRole: 'Crew guide',
      countsForManPowerAfterMinutes: 15
    };
  }
  if (!backupAbsent) {
    return {
      openerHandle: backupHandle,
      openerRole: 'Grootman backup (covering today)',
      countsForManPowerAfterMinutes: 15
    };
  }
  return {
    openerHandle: nextRotaHandle,
    openerRole: 'Next member on the rota (covering today)',
    countsForManPowerAfterMinutes: 15
  };
}

/**
 * MJ-34 / MJ-35 (Δ184, Δ185): assign exactly one human-reviewed award to every opted-in member,
 * using private suggestions with a deterministic fallback so nobody is left out.
 * Never ranks, never exposes suggestion counts, never lets AI read posts or pick an award.
 * @param {{
 *   optedInHandles: readonly string[],
 *   suggestions?: Record<string, string>,
 *   sensitiveCrew?: boolean,
 *   sensitiveAwardsEnabled?: boolean
 * }} input
 */
export function assignMonthlyHuddleAwards({
  optedInHandles,
  suggestions = {},
  sensitiveCrew = false,
  sensitiveAwardsEnabled = false
}) {
  if (sensitiveCrew && !sensitiveAwardsEnabled) {
    return {
      enabled: false,
      reason: 'sensitive_crew_default_off',
      assignments: /** @type {AssignedAward[]} */ ([]),
      showsSuggestionCounts: false,
      aiPicksAward: false,
      hasWinner: false
    };
  }
  const pool = REVIEWED_AWARD_POOL;
  const poolSet = new Set(pool);
  /** @type {AssignedAward[]} */
  const assignments = (optedInHandles ?? []).map((h, i) => {
    const suggested = suggestions[h];
    const picked = typeof suggested === 'string' && poolSet.has(suggested)
      ? suggested
      : pool[i % pool.length];
    return { handle: h, award: picked };
  });

  return {
    enabled: true,
    reason: null,
    assignments,
    showsSuggestionCounts: false,
    aiPicksAward: false,
    hasWinner: false
  };
}

/**
 * MJ-20: resolve a crew merge offer answer. Nobody moves without his explicit yes; any size may keep running.
 * @param {'join' | 'stay'} choice
 */
export function resolveCrewMergeChoice(choice) {
  if (choice === 'join') {
    return { moved: true, requiresExplicitYes: true, message: 'You chose to join the combined crew.' };
  }
  return {
    moved: false,
    requiresExplicitYes: true,
    message: 'Staying as you are. Any crew size can keep running.'
  };
}

/**
 * MJ-21: resolve leaving or moving crew silently (no guilt, nobody told why).
 * @param {'leave' | 'move'} action
 */
export function resolveCrewLeaveAction(action) {
  if (action === 'move') {
    return {
      action: 'move',
      notifiesCrewWhy: false,
      message: 'Asked the guide to move you quietly. Nobody in your current crew is told why.'
    };
  }
  return {
    action: 'leave',
    notifiesCrewWhy: false,
    message: 'You left the crew quietly. Nobody was told why, and the door stays open whenever you want a crew again.'
  };
}
