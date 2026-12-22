/**
 * goals-store.js — L431, his goals and his Sunday look-backs, ENCRYPTED on this phone (Brotherhood Growth spec §3:
 * "Goals stay on his phone (encrypted)"). Storage is private-store.js; nothing is ever sent.
 */
import { privateStore } from './private-store.js';

const store = privateStore('mcsa-goals');

/** @typedef {import('./goals.js').Goal} Goal */
/** @typedef {import('./goals.js').LookBack} LookBack */

/** @returns {Promise<{ goals: { id: number, goal: Goal }[], lastLookBack: LookBack | null, unreadable: number }>} */
export async function loadGoals() {
  const { records, unreadable } = await store.list();
  const goals = records.filter((r) => r.value?.kind === 'goal').map((r) => ({ id: r.id, goal: /** @type {Goal} */ (r.value.goal) }));
  const lbs = records.filter((r) => r.value?.kind === 'lookback').map((r) => /** @type {LookBack} */ (r.value.lb));
  const lastLookBack = lbs.sort((a, b) => (a.day < b.day ? 1 : -1))[0] ?? null;
  return { goals, lastLookBack, unreadable };
}

/** @param {Goal} goal @returns {Promise<number>} */
export const addGoal = (goal) => store.add({ kind: 'goal', goal });
/**
 * Change goal `id` as it is stored now (another tab's ticks are kept); refuses if it was deleted meanwhile.
 * @param {number} id @param {(g: Goal) => Goal} change
 */
export const changeGoal = (id, change) => store.update(id, (v) => ({ kind: 'goal', goal: change(/** @type {Goal} */ (v.goal)) }));
/** @param {number} id */
export const deleteGoal = (id) => store.remove(id);
/** @param {LookBack} lb */
export const addLookBack = (lb) => store.add({ kind: 'lookback', lb });
