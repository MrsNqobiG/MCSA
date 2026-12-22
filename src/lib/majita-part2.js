// Batch 06, part 1 (MJ-30, MJ-31, MJ-32, N11, MJ-06, MJ-07, MJ-09): pure domain helpers.
// Zero side effects, zero typed helpline numbers, no AI.
import cfg from '../../config/majita-part2.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   wins: number,
 *   draws: number,
 *   losses: number,
 *   winStreak: number,
 *   sensitive: boolean,
 *   manPowerHidden?: number
 * }} RawLeaderboardRow
 * @typedef {'win' | 'loss' | 'draw'} ResultKind
 * @typedef {'upcoming' | 'live' | 'ended' | 'no_moderator'} RitualState
 * @typedef {'link' | 'new_account' | 'scam_word' | 'anger_home'} HoldKind
 */

export const MAJITA_P2 = cfg;

/**
 * N11 Weekly Fireside ritual state guard: never starts when no moderator is present ([P]).
 * @param {{ requestedState?: string | null, moderatorPresent?: boolean }} [input]
 * @returns {RitualState}
 */
export function resolveRitualState({ requestedState = 'live', moderatorPresent = true } = {}) {
  if (requestedState === 'ended') return 'ended';
  if (!moderatorPresent) return 'no_moderator';
  if (requestedState === 'upcoming') return 'upcoming';
  return 'live';
}

/**
 * MJ-09 Post held for a moderator reason & copy resolution (Δ045, Δ181).
 * Never promises a review wait time (H17).
 * @param {string | null | undefined} kind
 */
export function resolveHeldPostReason(kind) {
  if (kind === 'anger_home') {
    return {
      kind: /** @type {HoldKind} */ ('anger_home'),
      isAngerHome: true,
      message: cfg.mj09.angerDraftNotice,
      promisesTime: false
    };
  }
  const safeKind = kind === 'new_account' || kind === 'scam_word' ? kind : 'link';
  return {
    kind: /** @type {HoldKind} */ (safeKind),
    isAngerHome: false,
    message: cfg.mj09.autoReasons[safeKind],
    promisesTime: false
  };
}

