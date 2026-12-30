// N5 (/webinars). Its own file, so no other page brings these words to a phone (F415).
import cfg from '../../config/webinars.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   speaker: string,
 *   role: string,
 *   length: string,
 *   audioMb: number,
 *   videoMb: number,
 *   summary: string,
 *   transcript: readonly string[]
 * }} WebinarItem
 */

export const WEBINARS = cfg;
/** @type {readonly WebinarItem[]} */
export const DEMO_WEBINARS = /** @type {WebinarItem[]} */ (cfg.demoWebinars);

/**
 * Filter webinars cleanly for offline / downloaded-only mode (N5).
 * @param {readonly WebinarItem[]} list
 * @param {{ onlySaved?: boolean, savedIds?: readonly string[] }} [opts]
 * @returns {WebinarItem[]}
 */
export function filterWebinars(list, { onlySaved = false, savedIds = [] } = {}) {
  if (!onlySaved) return [...(list ?? [])];
  const set = new Set(savedIds ?? []);
  return (list ?? []).filter((w) => set.has(w.id));
}
