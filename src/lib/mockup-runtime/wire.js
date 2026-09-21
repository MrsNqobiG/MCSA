/**
 * wire.js — where the mock-up meets the real backend.
 *
 * The generated logic (src/lib/mockup/logic.js) is the design's demo behaviour, verbatim.
 * Real behaviour is layered on here by wrapping renderVals() and intercepting navigation,
 * one flow at a time, in CLAUDE.md §8 priority order. Anything not yet wired keeps the
 * mock-up's demo behaviour and stays labelled as demo data.
 *
 * Deliberately NOT wired: the help path (A7 → A8). Data-Lifecycle type 6 — the help
 * button "needs no data collection at all" — so tapping through to the numbers creates
 * no ticket, no record, no request.
 *
 * Wired so far:
 *   - screenId on the view-model (tests, deep links)
 *   - showHelpBadge: the seven screens with no help route of their own (ledger L12/L13;
 *     operator approved 21 Sep)
 *   - ONBOARDING (M2): A2b "Sharp. Let's set you up" → the host's handle/passphrase step
 *     (the mock-up has no such screen) → account + the A2 acknowledgements + the A2b
 *     switches saved as consent records → recovery codes → A3. Leaving A3 saves the
 *     avatar recipe.
 */

/** Screens with no Help tab, no help control and no Back in the design itself. */
export const NEEDS_HELP_BADGE = new Set(['role', 'consent', 'avatar', 'pro3', 'expert', 'health', 'mod']);

/**
 * @param {any} logic an instance of the mock-up's Component
 * @param {{ signedIn: () => boolean,
 *           requestJoin: (payload: {role: string, acks: boolean[], consents: boolean[]}, resume: () => void) => void,
 *           saveAvatar: (recipe: Record<string, number>) => void }} [host]
 */
export function wire(logic, host) {
  const baseRender = logic.renderVals.bind(logic);
  logic.renderVals = () => {
    const v = baseRender();
    v.screenId = logic.state.screen;
    v.showHelpBadge = NEEDS_HELP_BADGE.has(logic.state.screen) && !logic.state.overlay;
    return v;
  };

  if (host) {
    const baseGo = logic.go;
    logic.go = (screen, extra = {}) => {
      const from = logic.state.screen;
      if (from === 'consent' && screen === 'avatar' && !host.signedIn()) {
        host.requestJoin(
          { role: 'member', acks: [...logic.state.popia], consents: [...logic.state.consents] },
          () => baseGo(screen, extra)
        );
        return;
      }
      if (from === 'avatar' && screen === 'home' && host.signedIn()) host.saveAvatar({ ...logic.state.avSel });
      return baseGo(screen, extra);
    };
  }
  return logic;
}
