/**
 * plans.js — Better Man Plans, batch 12 part 2 (N91, N92, BM-09, BM-30, N116, BM-07, BM-08, BM-31). Pure rules.
 * A Plan IS a goal from goals.js (renamed to Plan, Δ032): his own words + an if-then step, encrypted on his phone by
 * goals-store.js. This file adds only what the nine screens need on top: the guided goal journal (WOOP + reflection),
 * where a Plan stands with its co-signer, and turning an accepted task offer into a Plan. No AI, no scoring of him.
 */
import cfg from '../../config/plans.v0.json';
import { newGoal, changeStep, MAX_WORDS } from './goals.js';

export const PLANS_COPY = cfg;

const clean = (/** @type {unknown} */ s) => {
  const t = String(s ?? '').trim();
  if (t.length > MAX_WORDS) throw new Error(`Keep each answer under ${MAX_WORDS} characters.`);
  return t;
};

/** @typedef {{ wish: string, outcome: string, obstacle: string, ifPart: string, thenPart: string, did: string, happened: string, learned: string, next: string, gratitude: string }} JournalAnswers */
/** @typedef {JournalAnswers & { at: number }} PlanJournal */

export const JOURNAL_FIELDS = Object.freeze(['wish', 'outcome', 'obstacle', 'ifPart', 'thenPart', 'did', 'happened', 'learned', 'next', 'gratitude']);

/**
 * One guided-journal entry for a Plan (BM-30). Every prompt may be skipped; an entry with nothing written is refused
 * so an empty Save never pretends to have kept something.
 * @param {Partial<Record<keyof JournalAnswers, unknown>>} input @returns {PlanJournal}
 */
export function planJournal(input, now = Date.now()) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const k of JOURNAL_FIELDS) out[k] = clean(input[/** @type {keyof JournalAnswers} */ (k)]);
  if (JOURNAL_FIELDS.every((k) => !out[k])) throw new Error('Answer at least one prompt, or go back without saving.');
  return { .../** @type {JournalAnswers} */ (out), at: now };
}

/** @typedef {{ shareId: string, title: string, step?: string, cosignedAt: string | null, tweak: string | null, tweakLost?: boolean, titleLost?: boolean, memberHandle?: string, brother?: boolean, ref?: string, by?: string | null, seen?: boolean, declined?: boolean }} Share */

/** @typedef {'waiting' | 'cosigned' | 'tweak' | 'declined' | 'gone'} Standing */
/** @param {Share} s @returns {Standing} what he can act on first: an answer is never hidden because the man has since left */
const standing = (s) => s.cosignedAt ? 'cosigned' : s.declined ? 'declined' : s.tweak || s.tweakLost ? 'tweak' : s.brother && !s.by ? 'gone' : 'waiting';
const ORDER = ['cosigned', 'tweak', 'waiting', 'declined', 'gone'];

/**
 * Where a Plan stands with its co-signer. The Plan itself never leaves the phone; only what he chose to share is on the
 * server. A brother's (F12) is found by the random number kept with the Plan, so a new Plan with an old name starts clean;
 * his grootman's by its title, as before. With both, the one that got furthest is shown.
 * @param {{ title: string, ref?: string }} plan @param {Share[]} shares
 * L942: 'unknown' = nothing matched, but the name of one shared copy could not be read, so it may be this Plan's.
 * @returns {{ state: 'none' } | { state: 'unknown' } | { state: Standing, share: Share }}
 */
export function cosignState(plan, shares) {
  const best = shares.filter((s) => (s.brother ? !!plan.ref && s.ref === plan.ref : !s.titleLost && s.title === plan.title))
    .sort((a, b) => ORDER.indexOf(standing(a)) - ORDER.indexOf(standing(b)))[0];
  return best ? { state: standing(best), share: best } : { state: shares.some((s) => s.titleLost && !s.brother) ? 'unknown' : 'none' };
}
/** L942: a copy he shared did not open, so we can't say if it is this one's. How many did not open is not known here: never "one". ⟦COPY-UNREVIEWED⟧ @param {'goal' | 'Plan'} what */
export const copyLost = (what) => `At least one copy you shared could not be read, so we can't say if it is this ${what}. The fault is on our side.`;
/** Whether somebody still backs it or may; if not he may ask another man. @param {ReturnType<typeof cosignState>} c */
export const stillAsked = (c) => c.state !== 'none' && c.state !== 'unknown' && c.state !== 'declined' && !(c.share.brother && !c.share.by);

/**
 * BM-08 "Use it": the co-signer's one line becomes the step's "I will" part; his "when" stays. He decides; nothing
 * changes unless he taps it.
 * @param {import('./goals.js').Goal} plan @param {string} tweak
 */
export const useTweak = (plan, tweak) => changeStep(plan, { when: plan.step.when, will: tweak });

/**
 * BM-31 Accept: a task offer becomes an active Plan in his own store (a step he can drop any time in BM-09).
 * @param {{ type: string, line: string, theme: string, when: string }} offer
 */
export const planFromOffer = (offer, now = Date.now()) => newGoal({ theme: offer.theme, title: `${offer.type}: ${offer.line}`.slice(0, MAX_WORDS), when: offer.when, will: offer.line }, now);

/** what the server takes for a step: "When <300>, I will <300>." */
export const STEP_MAX = 2 * MAX_WORDS + 20;

/** a plan id from the URL: a positive whole number (goals-store ids), else null @param {string | null | undefined} raw */
export function planIdOf(raw) {
  if (!raw || !/^[1-9][0-9]{0,9}$/.test(raw)) return null;
  return Number(raw);
}
