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

/** @typedef {{ shareId: string, title: string, step?: string, cosignedAt: string | null, tweak: string | null, memberHandle?: string }} Share */

/**
 * Where a Plan stands with its co-signer. A Plan is matched to the server's share by its title, as /goals does (the
 * Plan itself never leaves the phone; only what he chose to share is on the server).
 * @param {{ title: string }} plan @param {Share[]} shares
 * @returns {{ state: 'none' } | { state: 'waiting' | 'cosigned' | 'tweak', share: Share }}
 */
export function cosignState(plan, shares) {
  const share = shares.find((s) => s.title === plan.title);
  if (!share) return { state: 'none' };
  if (share.cosignedAt) return { state: 'cosigned', share };
  if (share.tweak) return { state: 'tweak', share };
  return { state: 'waiting', share };
}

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

/** a plan id from the URL: a positive whole number (goals-store ids), else null @param {string | null | undefined} raw */
export function planIdOf(raw) {
  if (!raw || !/^[1-9][0-9]{0,9}$/.test(raw)) return null;
  return Number(raw);
}
