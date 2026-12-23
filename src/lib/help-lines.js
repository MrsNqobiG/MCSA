// GC1 — from Gemini batch 01 (§4 Help), rewritten: pure helpers that group and label the crisis lines for
// /help/numbers and /help/someone-else. Never types a helpline number: callers pass the lines from
// $lib/generated/crisis-lines (generated from docs/extracted/crisis-lines.json + overrides). All lines are
// UNVERIFIED until the §12.4 human re-dial, and nothing here says otherwise.
// Changed from Gemini: a malformed line throws instead of vanishing (a number must never be hidden quietly);
// the unsourced SMS builder is gone (no source says any listed line takes SMS).
import helpCfg from '../../config/help-safety.v0.json';

/**
 * @typedef {{
 *   name: string,
 *   what: string,
 *   number: string,
 *   href: string,
 *   age?: number,
 *   pending?: boolean
 * }} CrisisLineItem
 * @typedef {{
 *   talk: CrisisLineItem[],
 *   text: CrisisLineItem[],
 *   danger: CrisisLineItem[],
 *   gbv: CrisisLineItem[]
 * }} GroupedCrisisLines
 */

export const HELP_SAFETY = helpCfg;

/**
 * A public emergency line (Police or Ambulance), by its label.
 * @param {CrisisLineItem} line
 */
export function isEmergencyLine(line) {
  return /\b(police|ambulance)\b/i.test(line.name);
}

/**
 * A text / WhatsApp line rather than a voice call.
 * @param {CrisisLineItem} line
 */
export function isTextLine(line) {
  return /^https:\/\/wa\.me\//i.test(line.href) || /\bwhatsapp\b/i.test(line.name);
}

/**
 * The operator-approved GBV row, by its label.
 * @param {CrisisLineItem} line
 */
export function isGbvLine(line) {
  return /\bgbv\b/i.test(line.name);
}

/**
 * Group the lines into Talk / Text or WhatsApp / Someone is in danger. Every line lands in exactly one of those
 * three; the GBV row is also listed in `gbv` for the page that shows it on its own.
 * @param {readonly CrisisLineItem[]} lines
 * @returns {GroupedCrisisLines}
 */
export function groupCrisisLines(lines) {
  /** @type {GroupedCrisisLines} */
  const g = { talk: [], text: [], danger: [], gbv: [] };
  for (const line of lines) {
    if (!line || !line.href || !line.number) throw new Error('help-lines: a crisis line has no number or link');
    if (isGbvLine(line)) g.gbv.push(line);
    if (isEmergencyLine(line)) g.danger.push(line);
    else if (isTextLine(line)) g.text.push(line);
    else g.talk.push(line);
  }
  return g;
}

/**
 * The honest check note for a line: none of them has a recorded human re-dial yet (§12.4).
 * @param {CrisisLineItem} line
 * @returns {string}
 */
export function checkNoteForLine(line) {
  return isEmergencyLine(line) ? helpCfg.checkNotes.emergencyUnchecked : helpCfg.checkNotes.helplineUnchecked;
}
