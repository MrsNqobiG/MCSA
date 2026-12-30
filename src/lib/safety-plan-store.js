/**
 * safety-plan-store.js — F152 (N24, HP-19): his own safety plan, kept ENCRYPTED on this phone only (operator, 25 Dec 2026).
 * The storage is private-store.js, the same as his journal. Nothing is ever sent. One record: what he saved for each step, and
 * the words of a step he has not saved yet. Every change starts from what is stored now, so two tabs never undo each other.
 */
import cfg from '../../config/safety-plan.v0.json';
import { inTurn, privateStore } from './private-store.js';

export const STEPS = cfg.steps;
export const MAX = 2000;
const NAME = 'mcsa-safety-plan', store = privateStore(NAME);
/** @typedef {Record<string, string>} Words */
/** @typedef {{ steps: Words, drafts: Words, unreadable: number }} Plan */

/** @param {unknown} v @returns {Words} only the steps we have, only text */
const words = (v) => Object.fromEntries(STEPS.flatMap(({ key }) => { const t = /** @type {Record<string, unknown> | undefined} */ (v)?.[key]; return typeof t === 'string' && t.trim() ? [[key, t]] : []; }));

/** What is on this phone. Looking never makes a store. @returns {Promise<Plan>} */
export async function loadPlan() {
  const { records, unreadable } = await store.list(), v = records.at(-1)?.value;
  return { steps: words(v?.steps), drafts: words(v?.drafts), unreadable };
}

/** @param {(p: { steps: Words, drafts: Words }) => void} change */
const alter = (change) => inTurn(NAME, async () => {
  const { records } = await store.list(), row = records.at(-1);
  /** @param {Record<string, unknown> | undefined} v */
  const next = (v) => { const p = { steps: words(v?.steps), drafts: words(v?.drafts) }; change(p); return p; };
  if (row) await store.update(row.id, next); // deleted in another tab meanwhile: it throws, and never brings the plan back
  else { const p = next(undefined); if (Object.keys(p.steps).length + Object.keys(p.drafts).length) await store.add(p); }
});
/** @param {string} key */
const known = (key) => { if (!STEPS.some((s) => s.key === key)) throw new Error('no such step'); };

/** Save a step; empty clears it. @param {string} key @param {string} text */
export async function saveStep(key, text) { known(key); await alter((p) => { p.steps[key] = text.slice(0, MAX); delete p.drafts[key]; if (!text.trim()) delete p.steps[key]; }); }
/** Keep what he is typing in a step until he saves it. Back to what he saved: nothing to keep. @param {string} key @param {string} text */
export async function keepDraft(key, text) { known(key); await alter((p) => { if (text === (p.steps[key] ?? '')) delete p.drafts[key]; else p.drafts[key] = text.slice(0, MAX); }); }
/** Delete the whole plan from this phone. @returns {Promise<boolean>} */
export const wipePlan = () => store.wipe();
