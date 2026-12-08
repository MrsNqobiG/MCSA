// L402 gate 8 (#18; operator 8 Dec, "Alert, then closable"): ONE definition of an urgent ticket, read by the raise, the
// claim lease, the timeout sweep, the alert outbox, the monitor, the expert queue's order and the admin close. Urgent is
// Tier 1, or not yet assessed: a request nobody has given a severity is treated as urgent until an expert assesses it
// (the build has no assess action today, so it stays urgent). Reachability never lowers severity (CLAUDE.md §2).
// The tiers themselves are ⟦CLINICIAN-UNSIGNED⟧ config (config/triage.v0.json).

/** @param {number | null | undefined} tier */
export const isUrgent = (tier) => tier === null || tier === undefined || tier === 1;

/** the same rule in SQL. Unqualified on purpose: clinical.crisis_tickets is the only table with a severity_tier column
 *  (guard: tests/unit/urgent.test.ts reads the migrations), so the column always names the ticket in scope. */
export const URGENT = () => '(severity_tier IS NULL OR severity_tier = 1)';
