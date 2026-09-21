/**
 * wire.js — where the mock-up meets the real backend.
 *
 * The generated logic (src/lib/mockup/logic.js) is the design's demo behaviour, verbatim.
 * Real behaviour is layered on here by wrapping renderVals() and overriding individual
 * handlers, one flow at a time, in CLAUDE.md §8 priority order. Anything not yet wired
 * keeps the mock-up's demo behaviour and stays labelled as demo data.
 *
 * Deliberately NOT wired: the help path (A7 → A8). Data-Lifecycle type 6 — the help
 * button "needs no data collection at all" — so tapping through to the numbers creates
 * no ticket, no record, no request. Tickets come from the composer / check-in flows,
 * behind consent.
 *
 * Wired so far:
 *   - screenId exposed on the view-model (tests, deep links)
 *   - showHelpBadge: the seven mock-up screens that have NO route of their own to the
 *     numbers (found by the crisis-path audit, ledger L12) get the design's own HELP badge,
 *     rendered by the host. Operator approved 21 Sep: "yes add the help badge to all seven".
 */

/** Screens with no Help tab, no help control and no Back in the design itself. */
export const NEEDS_HELP_BADGE = new Set(['role', 'consent', 'avatar', 'pro3', 'expert', 'health', 'mod']);

/** @param {any} logic an instance of the mock-up's Component */
export function wire(logic) {
  const baseRender = logic.renderVals.bind(logic);
  logic.renderVals = () => {
    const v = baseRender();
    v.screenId = logic.state.screen;
    v.showHelpBadge = NEEDS_HELP_BADGE.has(logic.state.screen) && !logic.state.overlay;
    return v;
  };
  return logic;
}
