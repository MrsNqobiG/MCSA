// Batch 07, part 2 (N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, MJ-21): pure domain logic for
// starting a crew, crew page, shared crew goals (Δ131), huddles (Δ086, Δ145), monthly huddle awards
// (Δ184, Δ185), crew merges, and silent leaving. Zero network calls, zero AI, strict boundary checks.

/**
 * @typedef {{ handle: string, award: string }} AssignedAward
 */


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
