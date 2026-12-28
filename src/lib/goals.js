/**
 * goals.js — L431, Better Man → My goals (N91/N92; Brotherhood Growth spec §3, Better Me Journal spec §2). Pure rules.
 * A goal is a theme, his own words and a next tiny step written as an if-then plan ("When ___, I will ___."). He answers
 * Done or Not today; nothing resets, nothing is lost, there is no run count; every day with a Done counts once towards
 * "days you showed up". He can pause a goal with one tap. Sunday brings a 30-second look-back. Stored only on his phone,
 * encrypted (journal-store.js). No AI, no scoring of him.
 */
import cfg from '../../config/goals.v0.json';

export const THEMES = Object.freeze(cfg.themes.map((t) => Object.freeze({ ...t, starters: Object.freeze([...t.starters]) })));
const LOOK_BACK = cfg.lookBack;

/** @typedef {{ when: string, will: string }} Step */
/** @typedef {{ day: string, outcome: 'done' | 'not_today', at: number }} Tick */
/** F48: the days (0 Sunday to 6) and the time he picked, by his phone's own clock @typedef {{ days: number[], at: string }} Remind */
/** @typedef {{ theme: string, title: string, step: Step, status: 'active' | 'paused', created: number, log: Tick[], ref?: string, remind?: Remind, reached?: string }} Goal `reached` (F418): the day he said he got there; it rests like a paused one */

export const MAX_WORDS = 300; // characters per field: enough for a goal or a step, never an essay
const clean = (/** @type {unknown} */ s) => {
  const t = String(s ?? '').trim();
  if (t.length > MAX_WORDS) throw new Error(`Keep it under ${MAX_WORDS} characters.`);
  return t;
};

/** his phone's own calendar day, YYYY-MM-DD @param {number} at */
export function dayOf(at) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** @param {{ when: unknown, will: unknown }} s @returns {Step} */
function stepOf(s) {
  const when = clean(s.when), will = clean(s.will);
  if (!when) throw new Error('Say when: a time or a place.');
  if (!will) throw new Error('Say the tiny step you will take.');
  return { when, will };
}

/** @param {{ theme: string, title: string, when: string, will: string }} input @returns {Goal} */
export function newGoal(input, now = Date.now()) {
  if (!THEMES.some((t) => t.id === input.theme)) throw new Error('Pick a theme.');
  const title = clean(input.title);
  if (!title) throw new Error('Write the goal in your own words, or pick one.');
  return { theme: input.theme, title, step: stepOf(input), status: 'active', created: now, log: [] };
}

/** @param {Step} step */
export const ifThen = (step) => `When ${step.when}, I will ${step.will.replace(/[.!]+$/, '')}.`;

/** One answer per goal per day; a second answer the same day replaces the first. @param {Goal} g @param {'done' | 'not_today'} outcome */
export function tick(g, outcome, at = Date.now()) {
  if (g.status === 'paused') throw new Error('This goal is paused. Pick it up again first.');
  if (outcome !== 'done' && outcome !== 'not_today') throw new Error('unknown answer');
  const d = dayOf(at);
  return { ...g, log: [...g.log.filter((l) => l.day !== d), { day: d, outcome, at }] };
}

/** @param {Goal} g @param {{ when: string, will: string }} step */
export const changeStep = (g, step) => ({ ...g, step: stepOf(step) });

/** @param {Goal} g @param {boolean} paused */
export const setPaused = (g, paused) => ({ ...g, reached: paused ? g.reached : undefined, status: /** @type {'active' | 'paused'} */ (paused ? 'paused' : 'active') });

/** F418 (BM-10): he got there. Kept with the day; no reminder and no step waits any more. The first day stays. @param {Goal} g @param {number} [at] @returns {Goal} */
export const reach = (g, at = Date.now()) => ({ ...g, status: 'paused', reached: g.reached ?? dayOf(at) });

/** @param {Goal} g @param {number} at */
export const doneOn = (g, at) => g.log.some((l) => l.day === dayOf(at) && l.outcome === 'done');

/** distinct days with at least one Done, across all his goals @param {Goal[]} goals */
export const daysShowedUp = (goals) => new Set(goals.flatMap((g) => g.log.filter((l) => l.outcome === 'done').map((l) => l.day))).size;

/** the Monday this week began, at midnight @param {number} now */
export function weekStart(now) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}
/** @typedef {{ day: string, worked?: string, next?: string }} LookBack that he looked back, and when. His words go to his journal (N93); before F16 they were kept here */
/** has he looked back this week? @param {LookBack | null} last @param {number} now */
export const lookedBack = (last, now) => !!last && last.day >= dayOf(weekStart(now));
/** due on the look-back weekday (Sunday) unless he already did it that week @param {LookBack | null} last @param {number} now */
export const lookBackDue = (last, now = Date.now()) => new Date(now).getDay() === LOOK_BACK.day && !lookedBack(last, now);

/** F48: opt-in, at the days and time he picks; null turns it off. It never leaves his phone. @param {Goal} g @param {{ days: number[], at: string } | null} r @returns {Goal} */
export function setReminder(g, r) {
  const { remind: _old, ...rest } = g;
  if (!r) return rest;
  const days = [...new Set(r.days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b);
  if (!days.length) throw new Error('Pick at least one day.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.at)) throw new Error('Pick a time.');
  return { ...rest, remind: { days, at: r.at } };
}
/** when today's reminder shows, or null: not on this day, paused, or he has answered today already @param {Goal} g @param {number} now */
export function reminderToday(g, now) {
  const d = new Date(now);
  if (!g.remind || g.status !== 'active' || !g.remind.days.includes(d.getDay()) || g.log.some((l) => l.day === dayOf(now))) return null;
  const [h, m] = g.remind.at.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
}
