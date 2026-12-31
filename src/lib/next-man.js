/**
 * F329: the app's page keeps the first man's things in memory. When his sign-in ends by itself and another man signs in on this phone (in a second
 * tab, or before somebody comes Back to the page), the page must know it, also when nothing else tells it. This only looks at whom the phone names;
 * it decides nothing itself. Where the phone names nobody it says nothing: only the server then knows, and refuses what a press would save (server/queued-by.ts otherMan).
 */
import { cookieMan, tagOf, whose } from './private-wipe.js';

const now = () => { const w = whose(); return cookieMan() ?? w.men[w.now]; };
/** The only presses the page itself stops: what the server would do for whoever is signed in, whoever pressed it. Every other press goes through, so a
 *  help button nobody has thought of here works too; one that saves something is refused by the server. Add here only what the server can't refuse. */
export const STOPS = ['[data-action="logOutNow"]'];
let stop = () => {};
/** @param {string} handle whose page it is; '' where only the phone knows (no signal)
 *  @param {(pressed: boolean, heavy: boolean) => unknown} seen another man is here: told once; whether a press was the first sign of it, and `heavy` as it was at that press; false: the page has nothing to close
 *  @param {() => boolean} heavy he has written words that bring up the help card */
export function watchMan(handle, seen, heavy) {
  stop();
  let mine = handle ? '' : now(), was = now();
  if (handle) tagOf(handle).then((t) => { mine = t; look(); }).catch(() => {});
  // a name the phone still had from before he signed in here is not a new man (`was`)
  const another = () => { const n = now(); if (n === mine) was = n; return !(!mine || !n || n === mine || n === was); };
  const look = () => { if (another()) { stop(); seen(false, false); } };
  const heard = (/** @type {any} */ e) => { if (e.type !== 'pageshow' || e.persisted) look(); };
  // The press itself: it does its work first, and only then the page closes, so that nothing the closing changes can take the button away under his finger
  const press = (/** @type {Event} */ e) => {
    if (!another()) return;
    stop(); const h = heavy();
    if (!(/** @type {Element} */ (e.target).closest?.(STOPS.join()))) setTimeout(() => seen(true, h));
    else if (seen(true, h) !== false) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  addEventListener('storage', heard); addEventListener('pageshow', heard); addEventListener('focus', heard); document.addEventListener('visibilitychange', heard); addEventListener('click', press, true);
  stop = () => { removeEventListener('storage', heard); removeEventListener('pageshow', heard); removeEventListener('focus', heard); document.removeEventListener('visibilitychange', heard); removeEventListener('click', press, true); };
}
