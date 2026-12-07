/**
 * L647 — which of the phone's caches a sign-out or an account deletion removes (operator, 28 Nov: both wipe everything
 * user-linked on the phone EXCEPT the offline crisis card and the app shell). The card's cache and the shell's cache hold
 * no personal data (the same for everyone; his data arrives through /api/*), and the service worker that serves the card
 * with no signal is never unregistered. Every other cache (the art cache keeps the faces he picked; anything older) goes.
 * The names must match src/service-worker.ts: tests/unit/wipe-caches.test.ts checks they do.
 */
export const HELP_CACHE = 'mcsa-help-v1';
export const SHELL_PREFIX = 'mcsa-shell-';

/**
 * L654 (gate 4): the shell is kept, but a shell cache written by an OLDER build can still hold a page that build rendered
 * with his words in it (before L436, /goals carried his shared goal words and his handle). An old shell lives on until
 * the new worker activates. So the private pages are removed from every kept shell cache at sign-out and deletion; each
 * is kept again, empty of him, the next time it is opened with signal. Must match KEPT_PAGE in src/service-worker.ts.
 */
export const PRIVATE_PAGES = Object.freeze(['/goals', '/journal']);

/** @param {readonly string[]} keys every cache name on this phone @returns {string[]} the ones to delete */
export function cachesToWipe(keys) {
  return keys.filter((k) => k !== HELP_CACHE && !k.startsWith(SHELL_PREFIX));
}
