// N101 milestones: their words (F3, 22 Dec 2026: which ones he reached is src/lib/server/progress.ts and progress-client.ts). The ON-19 notification and ON-21..23 avatar do-over rules were dropped with their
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

/** The words for sharing outside MCSA: no handle, no link, no tracking (H13). @param {{ title: string }} m */
export const buildMilestoneShareText = (m) => `${m.title} — Men's Conference SA.`;
