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
 * MJ-31 Fireside leaderboard (Δ125, Δ145):
 * - Excludes sensitive Firesides.
 * - Strips any Man Power fields so totals never leave the server/client boundary.
 * - Ranks Firesides ONLY by wins DESC, draws DESC, losses ASC, winStreak DESC, then name ASC.
 * @param {readonly RawLeaderboardRow[]} rows
 */
export function rankFiresideLeaderboard(rows) {
  return (rows ?? [])
    .filter((r) => r && r.sensitive !== true)
    .map((r) => ({
      id: r.id,
      name: r.name,
      wins: Math.max(0, Math.floor(Number(r.wins) || 0)),
      draws: Math.max(0, Math.floor(Number(r.draws) || 0)),
      losses: Math.max(0, Math.floor(Number(r.losses) || 0)),
      winStreak: Math.max(0, Math.floor(Number(r.winStreak) || 0))
    }))
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.draws - a.draws ||
        a.losses - b.losses ||
        b.winStreak - a.winStreak ||
        a.name.localeCompare(b.name)
    );
}

/**
 * MJ-30 Challenge result card (Δ125, Δ127, Δ175):
 * Win, loss, or draw — NEVER numeric totals, zero points lost.
 * @param {{
 *   outcome?: ResultKind | string,
 *   winnerName?: string,
 *   teamName?: string,
 *   role?: 'player' | 'supporter' | string
 * }} [input]
 */
export function resolveChallengeResultCard({
  outcome = 'win',
  winnerName = 'Fatherhood',
  teamName = 'Money & Hustle',
  role = 'player'
} = {}) {
  const cleanOutcome = outcome === 'loss' || outcome === 'draw' ? outcome : 'win';
  const cleanWinner = String(winnerName || 'Fatherhood').trim().slice(0, 48);
  const cleanTeam = String(teamName || 'Your Fireside').trim().slice(0, 48);
  const isSupporter = role === 'supporter';

  if (cleanOutcome === 'draw') {
    return {
      outcome: /** @type {ResultKind} */ ('draw'),
      heading: cfg.mj30.drawHeading,
      body: isSupporter ? cfg.mj30.supporterDraw : cfg.mj30.drawBody,
      encouragement: null,
      showsNumbers: false,
      pointsLost: 0
    };
  }
  if (cleanOutcome === 'loss') {
    return {
      outcome: /** @type {ResultKind} */ ('loss'),
      heading: cfg.mj30.lossHeading.replace('{winner}', cleanWinner),
      body: isSupporter
        ? cfg.mj30.supporterLoss
        : cfg.mj30.lossTeamLine.replace('{team}', cleanTeam),
      encouragement: cfg.mj30.lossEncouragement,
      showsNumbers: false,
      pointsLost: 0
    };
  }
  return {
    outcome: /** @type {ResultKind} */ ('win'),
    heading: cfg.mj30.winHeading.replace('{winner}', cleanWinner),
    body: isSupporter ? cfg.mj30.supporterWin : cfg.mj30.winBody,
    encouragement: null,
    showsNumbers: false,
    pointsLost: 0
  };
}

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

/**
 * MJ-06 Timeout notice model: strictly one Fireside only; never blocks help.
 * @param {{ roomName?: string, untilLabel?: string, reason?: string, state?: string }} [input]
 */
export function resolveTimeoutNotice({ roomName = 'Fatherhood', untilLabel = '', reason = '', state = 'active' } = {}) {
  const cleanRoom = String(roomName || 'Fatherhood').trim().slice(0, 48);
  const cleanUntil = String(untilLabel ?? '').trim().slice(0, 64) || cfg.mj06.defaultLengthOpen;
  const cleanReason =
    String(reason ?? '').trim().slice(0, 240) || 'A room rule was broken in this Fireside (reason recorded by moderator).';
  const cleanState = state === 'appealed' || state === 'ended' ? state : 'active';
  return {
    roomName: cleanRoom,
    untilLabel: cleanUntil,
    reason: cleanReason,
    state: cleanState,
    oneRoomOnly: true,
    helpBlocked: false
  };
}
