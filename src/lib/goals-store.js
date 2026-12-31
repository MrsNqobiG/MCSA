/**
 * goals-store.js — L431, his goals and his Sunday look-backs, ENCRYPTED on this phone (Brotherhood Growth spec §3:
 * "Goals stay on his phone (encrypted)"). Storage is private-store.js; nothing is ever sent.
 */
import { privateStore } from './private-store.js';

const store = privateStore('mcsa-goals');

/** @typedef {import('./goals.js').Goal} Goal */
/** @typedef {import('./goals.js').LookBack} LookBack */

/** @returns {Promise<{ goals: { id: number, goal: Goal }[], lastLookBack: LookBack | null, oldWords: LookBack[], unreadable: number }>} */
export async function loadGoals() {
  const { records, unreadable } = await store.list();
  const goals = records.filter((r) => r.value?.kind === 'goal').map((r) => ({ id: r.id, goal: /** @type {Goal} */ (r.value.goal) }));
  const lbs = records.filter((r) => r.value?.kind === 'lookback').map((r) => /** @type {LookBack} */ (r.value.lb));
  const lastLookBack = lbs.sort((a, b) => (a.day < b.day ? 1 : -1))[0] ?? null;
  return { goals, lastLookBack, oldWords: lbs.filter((l) => l.worked || l.next), unreadable };
}

/** @param {Goal} goal @returns {Promise<number>} */
export const addGoal = (goal) => store.add({ kind: 'goal', goal });
/**
 * Change goal `id` as it is stored now (another tab's ticks are kept); refuses if it was deleted meanwhile.
 * @param {number} id @param {(g: Goal) => Goal} change
 */
export const changeGoal = (id, change) => store.update(id, (v) => ({ kind: 'goal', goal: change(/** @type {Goal} */ (v.goal)) }));
/** @param {LookBack} lb */
export const addLookBack = (lb) => store.add({ kind: 'lookback', lb });
/** The words he wrote in look-backs before F16 (they were kept here, not in his journal); that he looked back stays. */
export async function forgetOldWords() {
  for (const r of (await store.list()).records) {
    const lb = r.value?.kind === 'lookback' ? /** @type {LookBack} */ (r.value.lb) : null;
    if (lb?.worked || lb?.next) await store.update(r.id, () => ({ kind: 'lookback', lb: { day: lb.day } }));
  }
}

/** @typedef {import('./plans.js').PlanJournal} PlanJournal */

/**
 * BM-30: a guided-journal entry for Plan `goalId`, encrypted beside it in the same store (so log-out wipes it with
 * the Plans). @param {number} goalId @param {PlanJournal} entry
 */
export const addPlanJournal = (goalId, entry) => store.add({ kind: 'plan-journal', goalId, entry });

/** @param {number} goalId @returns {Promise<PlanJournal[]>} newest first */
export async function loadPlanJournals(goalId) {
  const { records } = await store.list();
  return records
    .filter((r) => r.value?.kind === 'plan-journal' && r.value.goalId === goalId)
    .map((r) => /** @type {PlanJournal} */ (r.value.entry))
    .sort((a, b) => b.at - a.at);
}

/** Delete a Plan AND its guided-journal entries (BM-09 Delete), and an ask to back it that still waits on this phone (F500). @param {number} goalId */
export async function deletePlan(goalId) {
  const { records } = await store.list();
  for (const r of records) if (r.value?.kind === 'plan-journal' && r.value.goalId === goalId) await store.remove(r.id);
  const ref = /** @type {Goal | undefined} */ (records.find((r) => r.id === goalId)?.value?.goal)?.ref;
  if (ref) await (await import('./jobs')).dropJobsAbout(`cosign:${ref}`);
  await store.remove(goalId);
}

/**
 * F69: everything this store holds, from ONE read, for the file he keeps (ST-16): his Plans oldest first, each Plan's
 * journal, the words of look-backs from before F16, and how many records this phone could not open.
 * @returns {Promise<{ rows: { goal: Goal, journals: PlanJournal[] }[], oldWords: LookBack[], unreadable: number }>}
 */
export async function loadForExport() {
  const { records, unreadable } = await store.list();
  const rows = records
    .filter((r) => r.value?.kind === 'goal')
    .map((r) => ({
      goal: /** @type {Goal} */ (r.value.goal),
      journals: records.filter((j) => j.value?.kind === 'plan-journal' && j.value.goalId === r.id).map((j) => /** @type {PlanJournal} */ (j.value.entry))
    }))
    .sort((a, b) => a.goal.created - b.goal.created);
  const oldWords = records.filter((r) => r.value?.kind === 'lookback').map((r) => /** @type {LookBack} */ (r.value.lb)).filter((l) => l.worked || l.next);
  return { rows, oldWords, unreadable };
}
