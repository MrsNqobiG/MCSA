// The calm tools' timing engine (Coping Toolkit spec §1–§2; worklist CT-SHELL, CT-T1-T2). L406. Pure: no timers, no
// storage. Timings and words come from config/tools.v0.json (⟦CLINICIAN-UNSIGNED⟧). No AI, no guessing his state.
import cfg from '../../config/tools.v0.json';

/** @typedef {{ say: string, seconds: number }} Step */
/** @typedef {{ id: string, name: string, need: string, how: string, minutes: number[], defaultMinutes: number, minutesNote?: string, steps: Step[], evidence: { level: string, text: string, links: string[] } }} Tool */

/** @type {Tool[]} */
export const TOOLS = cfg.tools;
export const SAFETY = cfg.safety;
export const NOT_HELP = cfg.notHelp;
export const AFTER = cfg.afterwards;
export const COPY = cfg.copy;

/** @param {string} id @returns {Tool | null} */
export function toolById(id) { return TOOLS.find((t) => t.id === id) ?? null; }

/** @param {Tool} t */
export function cycleSeconds(t) { return t.steps.reduce((a, s) => a + s.seconds, 0); }

/** Whole rounds for a chosen length, rounded up so a breath is never cut off. @param {Tool} t @param {number} minutes */
export function rounds(t, minutes) { return Math.ceil((minutes * 60) / cycleSeconds(t)); }

/**
 * Where he is at `elapsedMs`: the step's words, whole seconds left in it, the round, and whether the session is done.
 * @param {Tool} t @param {number} elapsedMs @param {number} [minutes] @returns {{ say: string, left: number, step: number, round: number, done: boolean }}
 */
export function phaseAt(t, elapsedMs, minutes) {
  const ms = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const cycle = cycleSeconds(t) * 1000;
  const round = Math.floor(ms / cycle);
  const done = minutes != null && round >= rounds(t, minutes);
  let into = ms % cycle;
  for (let i = 0; i < t.steps.length; i++) {
    const len = t.steps[i].seconds * 1000;
    if (into < len) return { say: t.steps[i].say, left: Math.ceil((len - into) / 1000), step: i, round, done };
    into -= len;
  }
  return { say: t.steps[0].say, left: t.steps[0].seconds, step: 0, round, done };
}
