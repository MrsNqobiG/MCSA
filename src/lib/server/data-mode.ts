/**
 * L934 (operator 8 Dec, relayed: "Add it"): DATA_MODE=synthetic closes sign-up while a deployment may hold synthetic data
 * only (POPIA s72 lawyer gate, docs/deploy/render-setup.md §2). Unset or "live": open, as before. Any other value, a typo
 * included, closes it: the safe direction. Read on every call, so no restart order matters.
 * Help is NEVER closed: only the sign-up route and signUp() may import this (tests/tier1/data-mode.test.ts).
 */
export function signupClosed(): boolean {
  const v = process.env.DATA_MODE;
  return v !== undefined && v !== 'live';
}
