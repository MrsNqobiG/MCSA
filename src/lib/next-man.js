/**
 * F329: the app's page keeps the first man's things in memory. When his sign-in ends by itself and another man signs in on this phone (in a second
 * tab, or before somebody comes Back to the page), the page must know it, also when nothing else tells it. This only looks at whom the phone names;
 * it decides nothing itself. Where the phone names nobody it says nothing: the server then refuses a press (server/queued-by.ts otherMan).
 */
import { cookieMan, tagOf, whose } from './private-wipe.js';

const now = () => { const w = whose(); return cookieMan() ?? w.men[w.now]; };
const HELP = 'a[href^="tel:"], a[href^="sms:"], a[href^="/help"], a[href^="https://wa.me"], [form="help-now"]';
let stop = () => {};
/** @param {string} handle whose page it is; '' where only the phone knows (no signal) @param {() => unknown} seen another man is here: told once; false: the page has nothing to close, and the press goes on */
export function watchMan(handle, seen) {
  stop();
  let mine = handle ? '' : now(), was = now();
  if (handle) tagOf(handle).then((t) => { mine = t; look(); }).catch(() => {});
  // a name the phone still had from before he signed in here is not a new man (`was`)
  const look = () => { const n = now(); if (n === mine) was = n; if (!mine || !n || n === mine || n === was) return false; stop(); return seen() !== false; };
  const heard = (/** @type {any} */ e) => { if (e.type !== 'pageshow' || e.persisted) look(); };
  // the press itself: looked at before the page acts on it. Help always goes through
  const press = (/** @type {Event} */ e) => { if (look() && !(/** @type {Element} */ (e.target).closest?.(HELP))) { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('storage', heard); addEventListener('pageshow', heard); addEventListener('focus', heard); document.addEventListener('visibilitychange', heard); addEventListener('click', press, true);
  stop = () => { removeEventListener('storage', heard); removeEventListener('pageshow', heard); removeEventListener('focus', heard); document.removeEventListener('visibilitychange', heard); removeEventListener('click', press, true); };
}
