// N101 milestones (Gemini batch 04 part 2, reviewed 19 Dec 2026): pure rules — no Man Power, no handle on the outside
// share card, never right after help. The ON-19 notification and ON-21..23 avatar do-over rules were dropped with their
// screens (nothing behind them: no push sender, no vote API).
import cfg from '../../config/onboarding-part2.v0.json';

/**
 * @typedef {{ id: string, title: string, line: string }} MilestoneDef
 */

/** @type {readonly MilestoneDef[]} */
export const MILESTONES = /** @type {MilestoneDef[]} */ (cfg.n101.milestones);

/**
 * @param {string} id
 * @returns {MilestoneDef | null}
 */
export function milestoneById(id) {
  return MILESTONES.find((m) => m.id === id) ?? null;
}

/**
 * Build N101 share text. Outside cards omit handle by default and carry zero tracking (H13).
 * Never allowed right after crisis help.
 * @param {{ milestoneId: string, destination: 'crew' | 'wins' | 'outside', from?: string }} input
 */
export function buildMilestoneShareText({ milestoneId, destination, from = '' }) {
  if (from === 'help' || from === 'crisis' || from === 'heavy-checkin') {
    return { ok: false, reason: 'blocked_after_help' };
  }
  const m = milestoneById(milestoneId);
  if (!m) return { ok: false, reason: 'unknown_milestone' };
  if (destination === 'outside') {
    return {
      ok: true,
      destination,
      includesHandle: false,
      trackingEnabled: false,
      awardsManPower: false,
      text: `${m.title} — Men's Conference SA.`
    };
  }
  return {
    ok: true,
    destination,
    includesHandle: true,
    trackingEnabled: false,
    awardsManPower: false,
    text: `${m.title}: ${m.line}`
  };
}
