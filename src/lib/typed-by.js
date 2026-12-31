/**
 * F320: a browser puts what stood in a page's boxes back when somebody comes Back to it, reloads it or opens a closed tab again. On a shared
 * phone that is the next man, also after a log-out. So this tab notes who was here when a page was typed in (his short hash, never a word of
 * it), and a page that comes back is emptied unless he still is. Nothing known: emptied. His own drafts are kept elsewhere and come back by themselves.
 * Every page loads this first, so it is kept small.
 */
import { cookieMan, startAgain, whose } from './private-wipe.js';

/** a random word for this phone's present life: every log-out clears it (beginClearing), so a page typed in before one can be told apart */
const LIFE = 'mcsa.typed.life', path = () => location.pathname, key = () => 'mcsa.typed.' + path();
const man = () => cookieMan() ?? whose().men[whose().now] ?? '';
/** when, who, in which life of the phone. No sign-in lasts longer than 12 hours (auth.ts): after that he is signed out for certain
 *  @type {() => string[] | undefined} */
const noted = () => { try { return sessionStorage.getItem(key())?.split(' '); } catch { return; } };
const stillHis = () => { const n = noted(); return n && n[1] === man() && n[2] === localStorage.getItem(LIFE) && Date.now() - +n[0] < 432e5; };
function note() {
  try {
    localStorage.setItem(LIFE, localStorage.getItem(LIFE) || String(Math.random()));
    sessionStorage.setItem(key(), [Date.now(), man(), localStorage.getItem(LIFE)].join(' '));
  } catch { try { sessionStorage.removeItem(key()); } catch { /* storage is blocked: emptied next time */ } }
}
const BOX = 'textarea, input:not([type=hidden], [type=checkbox], [type=radio], [type=submit], [type=button], [type=file])';
/** the boxes that hold something the page itself did not put there @returns {HTMLTextAreaElement[]} */
const filled = () => /** @type {HTMLTextAreaElement[]} */ ([...document.querySelectorAll(BOX)]).filter((b) => b.value !== b.defaultValue);
/** @param {HTMLTextAreaElement[]} boxes @param {boolean} [running] the page's own code already runs, so it is told as well */
const empty = (boxes, running) => boxes.forEach((b) => { b.value = b.defaultValue; if (running) b.dispatchEvent(new Event('input', { bubbles: true })); });
/** Still his, but has his sign-in run out by itself? Only MCSA knows, and only its real answer counts ("Only with signal"), never the browser's
 *  old copy of one. What he has changed since stays. @param {HTMLTextAreaElement[]} boxes */
async function ended(boxes) {
  const was = boxes.map((b) => b.value);
  try { if ((await (await fetch('/api/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json()).signedIn === false) empty(boxes.filter((b, i) => b.value === was[i]), true); } catch { /* no answer: nothing is taken for that */ }
}

/** once, before the page's own code reads its boxes */
export function emptyForTheNext() {
  const came = man(), look = (/** @type {boolean} */ running) => {
    const had = filled();
    if (!had.length) return;
    // Typed, or put back by the browser? A page opened anew: he was quicker than this script. The box he is in now: the same. A page brought back, or a
    // closed tab opened again, still has its old place in the tab's history (SvelteKit writes the time there), whatever the browser calls the visit
    const place = history.state, anew = /** @type {any} */ (performance.getEntriesByType('navigation')[0])?.type === 'navigate' && (!place || place['sveltekit:metadata']?.historyIndex >= performance.timeOrigin);
    const his = running ? [] : had.filter((b) => anew || (b === document.activeElement && !b.autofocus));
    const back = had.filter((b) => !his.includes(b));
    if (stillHis()) { if (came && back.length) void ended(back); return; } // what he typed just now stays, also when his sign-in has ended
    empty(back, running);
    if (his.length) note();
  };
  look(false);
  addEventListener('input', (e) => { if (e.isTrusted && /** @type {Element} */ (e.target).matches(BOX)) note(); }, true);
  // a page the browser kept whole, with everything on it: another man gets it afresh. After a log-out the boxes go, and a private page leaves by itself (private-store.js moved). On a help page and in the app only the boxes go: the numbers stay up
  addEventListener('pageshow', (/** @type {any} */ e) => { if (e.persisted) { if (man() && man() !== came && !/^\/(help(\/|$)|$)/.test(path())) startAgain(); else look(true); } });
}
