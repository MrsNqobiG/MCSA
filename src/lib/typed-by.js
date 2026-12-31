/**
 * F320: a browser puts what stood in a page's boxes back when somebody comes Back to it, reloads it or opens a closed tab again. On a shared
 * phone that is the next man, also after a log-out. So this tab notes who was here when a page was typed in (his short hash, never a word of
 * it), and a page that comes back is emptied unless he still is. Nothing known: emptied. His own drafts are kept elsewhere and come back by themselves.
 * Every page loads this first, so it is kept small.
 */
import { cookieMan, startAgain, whose } from './private-wipe.js';

/** a random word for this phone's present life: every log-out clears it (beginClearing), so a page typed in before one can be told apart */
const LIFE = 'mcsa.typed.life', path = () => location.pathname, key = () => 'mcsa.typed.' + path();
const STAYS = /^\/(help(\/|$)|$)/;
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
/** a box, a tick, a choice or a list: each has the parts it needs @typedef {Omit<HTMLInputElement & HTMLSelectElement, 'type'> & { type: string }} Box */
/** the place in a list that the page itself chose @param {Box} b */
const first = (b) => Math.max(0, [...b.options].findIndex((o) => o.defaultSelected));
const BOX = 'textarea, select, input:not([type=hidden], [type=submit], [type=button], [type=file])';
/** F327: what a box, a tick, a choice or a list holds now, and what the page itself put there @param {Box} b */
const held = (b) => b.type === 'checkbox' || b.type === 'radio' ? [b.checked, b.defaultChecked] : b.options ? [b.selectedIndex, first(b)] : [b.value, b.defaultValue];
/** the boxes that hold something the page itself did not put there @returns {Box[]} */
const filled = () => /** @type {Box[]} */ (/** @type {unknown} */ ([...document.querySelectorAll(BOX)])).filter((b) => { const [now, own] = held(b); return now !== own; });
/** a tick, a choice or a list @param {Box} b */
const picked = (b) => /^(checkbox|radio|select-one)$/.test(b.type);
/** @param {Box[]} boxes @param {boolean} [running] the page's own code already runs, so it is told as well. For ticks, choices and lists only a reset of their
 *  form tells it truly, and it needs no signal. One outside a form is a setting or a filter, no answer waiting to be sent: it stays */
function empty(boxes, running) {
  for (const b of boxes) {
    if (!picked(b)) { b.value = b.defaultValue; if (running) b.dispatchEvent(new Event('input', { bubbles: true })); }
    else if (running) b.form && HTMLFormElement.prototype.reset.call(b.form);
    else if (b.options) b.selectedIndex = first(b); else b.checked = b.defaultChecked;
  }
}
/** Still his, but has his sign-in run out by itself? Only MCSA knows, and only its real answer counts ("Only with signal"), never the browser's
 *  old copy of one. What he has changed since stays, and so do the choices once he has touched the page. @param {Box[]} boxes */
async function ended(boxes) {
  const was = boxes.map((b) => held(b)[0]), at = noted()?.[0];
  try { if ((await (await fetch('/api/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json()).signedIn === false) empty(boxes.filter((b, i) => held(b)[0] === was[i] && (!picked(b) || at === noted()?.[0])), true); } catch { /* no answer: nothing is taken for that */ }
}

/** once, before the page's own code reads its boxes */
export function emptyForTheNext() {
  /** did anybody choose or type here, or did all that differs come from the page itself? */
  let touched = false;
  const came = man(), look = (/** @type {boolean} */ running) => {
    const had = filled();
    if (!had.length || (running && !touched && man() === came)) return;
    touched = true;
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
  addEventListener('input', (e) => { if (e.isTrusted && /** @type {Element} */ (e.target).matches(BOX)) { touched = true; note(); } }, true);
  // a page the browser kept whole, with everything on it: another man gets it afresh. After a log-out the boxes go, and a private page leaves by itself (private-store.js moved). On a help page and in the app only the boxes go: the numbers stay up
  addEventListener('pageshow', (/** @type {any} */ e) => { if (e.persisted) { if (man() && man() !== came && !STAYS.test(path())) startAgain(); else look(true); } });
}
