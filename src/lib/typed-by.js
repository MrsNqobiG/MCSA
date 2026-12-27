/**
 * F320: a browser puts what stood in a page's boxes back when somebody comes Back to it, reloads it or opens a closed tab again. On a shared
 * phone that is the next man, also after a log-out. So this tab notes who was here when a page was typed in (his short hash, never a word of
 * it), and a page that comes back is emptied unless he still is. Nothing known: emptied. His own drafts are kept elsewhere and come back by themselves.
 */
import { cookieMan, startAgain, whose } from './private-wipe.js';

const LONG = 12 * 3600_000; // no sign-in lasts longer (auth.ts): after this, whoever typed is signed out for certain
/** a random word for this phone's present life: every log-out clears it (beginClearing), so a page typed in before one can be told apart */
const LIFE = 'mcsa.typed.life';
const key = () => 'mcsa.typed.' + location.pathname;
const man = () => cookieMan() ?? whose().men[whose().now] ?? '';
const isBox = (/** @type {EventTarget | null} */ b) => b instanceof HTMLTextAreaElement || (b instanceof HTMLInputElement && !['hidden', 'checkbox', 'radio', 'submit', 'button', 'file'].includes(b.type));

/** Is the man who typed here still the one with the phone? */
function stillHis() {
  try {
    const n = JSON.parse(sessionStorage.getItem(key()) ?? 'null');
    return !!n && n.man === man() && n.life === localStorage.getItem(LIFE) && Date.now() - n.at < LONG;
  } catch { return false; }
}
const noted = () => { try { return !!sessionStorage.getItem(key()); } catch { return false; } };
function note() {
  try {
    if (!localStorage.getItem(LIFE)) localStorage.setItem(LIFE, crypto.randomUUID());
    sessionStorage.setItem(key(), JSON.stringify({ man: man(), life: localStorage.getItem(LIFE), at: Date.now() }));
  } catch { try { sessionStorage.removeItem(key()); } catch { /* storage is blocked: emptied next time */ } }
}
/** the boxes that hold something the page itself did not put there @returns {HTMLTextAreaElement[]} */
const filled = () => /** @type {HTMLTextAreaElement[]} */ ([...document.querySelectorAll('textarea, input')].filter((b) => isBox(b) && /** @type {HTMLTextAreaElement} */ (b).value !== /** @type {HTMLTextAreaElement} */ (b).defaultValue));
/** @param {HTMLTextAreaElement[]} boxes @param {boolean} running the page's own code already runs, so it is told as well */
function empty(boxes, running) {
  for (const b of boxes) { b.value = b.defaultValue; if (running) b.dispatchEvent(new Event('input', { bubbles: true })); }
}

/** once, before the page's own code reads its boxes */
export function emptyForTheNext() {
  const came = man(), had = filled();
  // Typed, or put back by the browser? A page opened anew with no note about it: he was quicker than this script. The box he is in now: the same.
  const type = /** @type {PerformanceNavigationTiming | undefined} */ (performance.getEntriesByType('navigation')[0])?.type;
  const early = had.length && ((type === 'navigate' && !noted()) || had.some((b) => b === document.activeElement && !b.autofocus));
  if (had.length && !stillHis()) { if (type !== 'navigate' || noted()) empty(had.filter((b) => b !== document.activeElement || b.autofocus), false); if (early) note(); }
  else if (had.length && came) ended(had.map((b) => [b, b.value]));
  addEventListener('input', (e) => { if (e.isTrusted && isBox(e.target)) note(); }, true);
  // a page the browser kept whole, with everything on it: another man gets it afresh. On a help page only the boxes go: the numbers stay up
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (man() === came) { const now = filled(); if (now.length && !stillHis()) empty(now, true); else if (now.length && came) ended(now.map((b) => [b, b.value])); return; }
    if (location.pathname === '/' || /^\/help(\/|$)/.test(location.pathname)) empty(filled(), true); else startAgain();
  });
}
/** Has his sign-in run out by itself? Only MCSA knows, and only its real answer counts. What he has changed since the page came back stays. @param {[HTMLTextAreaElement, string][]} boxes */
function ended(boxes) {
  fetch('/api/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(async (r) => {
    if (r.ok && (await r.json())?.signedIn === false) empty(boxes.filter(([b, was]) => b.value === was).map(([b]) => b), true);
  }).catch(() => { /* no answer: nothing is taken for that ("Only with signal") */ });
}
