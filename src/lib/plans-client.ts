// Batch 12 part 2 — load one Plan (an encrypted goal on this phone) for the Plans pages. Client-side only.
import { loadGoals } from '$lib/goals-store.js';
import { newGoal } from '$lib/goals.js';

type Goal = ReturnType<typeof newGoal>;

export type { Goal };
export type PlanRow = { id: number; goal: Goal };
export type PlanLoad = { state: 'ready'; rows: PlanRow[] } | { state: 'unavailable' };

export async function loadPlans(): Promise<PlanLoad> {
  try {
    const r = await loadGoals();
    return { state: 'ready', rows: r.goals.sort((a, b) => a.goal.created - b.goal.created) };
  } catch {
    return { state: 'unavailable' };
  }
}
