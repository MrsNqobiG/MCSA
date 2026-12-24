import { vi } from 'vitest';

/**
 * L750 — for a test about the SHARED count. The limiter waits 300 ms for the shared store, then counts alone, at half the
 * limit for sign-ins. That is right in the app; in a test it lets one slow moment on a busy machine change the answer.
 * Here only that wait never runs out, so the store always gets to answer. Every other timer is real, and the limiter is
 * not changed. What happens when the store does not answer has tests of its own.
 * budgetMs: the limiter's own LIMIT_BUDGET_MS, passed in because loading the limiter from here would load it before a test
 * has set its environment. Returns the undo.
 */
export function storeAlwaysAnswers(budgetMs: number): () => void {
  const real = globalThis.setTimeout;
  const spy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: (...a: unknown[]) => void, ms?: number, ...a: unknown[]) => real(ms === budgetMs ? () => {} : fn, ms, ...a)) as typeof setTimeout);
  return () => { spy.mockRestore(); };
}
