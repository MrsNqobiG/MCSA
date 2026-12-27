// N6 (L1104): his sign-in ended while he was somewhere. Where "Sign in" goes from here, so he comes back to the page he was on.
// Reads two notes of private-wipe.js by name instead of importing it: every page with a "signed out" state would pull in the phone's stores.
// tests/unit/sign-in-again.test.ts holds the names together.
/** Somebody signed in on this phone and did not log out: then "you are signed out" is news to him. */
export function wasHere() {
  if (/(?:^|; )mcsa_named=[0-9a-f]{16}(?:;|$)/.test(document.cookie)) return true;
  try { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? ''); return !!w.men?.[w.now]; } catch { return false; }
}
/** words in a box that leaving this page would lose */
const typed = () => [.../** @type {NodeListOf<HTMLTextAreaElement | HTMLInputElement>} */ (document.querySelectorAll('textarea, input:not([type="checkbox"], [type="radio"], [type="hidden"])'))].some((e) => e.value.trim() !== '');
/** The page can't open without him. Null: what waits on this phone has its own words for it (tests/e2e/waiting.spec.ts), he was not signed in here, or he has words on it: then the page says so itself and he stays. */
export const endedHref = () => (location.pathname !== '/settings/waiting' && wasHere() && !typed() && !document.querySelector('[data-unsent]') ? '/session-expired?next=' + encodeURIComponent(location.pathname + location.search) : null);
