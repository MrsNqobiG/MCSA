/**
 * F320: a browser puts what stood in a page's boxes back when somebody comes Back to it, reloads it or opens a closed tab again. On a shared
 * phone that is the next man, also after a log-out. So this tab notes who was here when a page was typed in (his short hash, never a word of
 * it), and a page that comes back is emptied unless he still is. Nothing known: emptied. His own drafts are kept elsewhere and come back by themselves.
 */
import { cookieMan, markNow, startAgain, whose } from './private-wipe.js';

const LONG = 12 * 3600_000; // no sign-in lasts longer (auth.ts): after this, whoever typed is signed out for certain
const key = () => 'mcsa.typed.' + location.pathname;
const man = () => cookieMan() ?? whose().men[whose().now] ?? '';
const isBox = (/** @type {EventTarget | null} */ b) => b instanceof HTMLTextAreaElement || (b instanceof HTMLInputElement && !['hidden', 'checkbox', 'radio', 'submit', 'button', 'file'].includes(b.type));

/** Is the man who typed here still the one with the phone? A log-out takes this tab's note away; in another tab it changes the phone's marker. */
function stillHis() {
  const n = JSON.parse(sessionStorage.getItem(key()) ?? 'null');
  return !!n && n.man === man() && (!n.mark || n.mark === markNow()) && Date.now() - n.at < LONG;
}
/** @param {boolean} running the page's own code already runs, so it is told as well; else a box he is in now is left to him: he was quicker than the page */
function empty(running) {
  for (const el of document.querySelectorAll('textarea, input')) {
    const b = /** @type {HTMLTextAreaElement} */ (el);
    if (!isBox(b) || b.value === b.defaultValue || (!running && b === document.activeElement)) continue;
    b.value = b.defaultValue;
    if (running) b.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/** once, before the page's own code reads its boxes */
export function emptyForTheNext() {
  const his = (() => { try { return stillHis(); } catch { return false; } })(), came = man();
  if (!his) empty(false);
  addEventListener('input', (e) => { if (e.isTrusted && isBox(e.target)) try { sessionStorage.setItem(key(), JSON.stringify({ man: man(), mark: markNow(), at: Date.now() })); } catch { /* storage is blocked: emptied next time */ } }, true);
  // a page the browser kept whole, with everything on it: another man gets it afresh. On a help page only the boxes go: the numbers stay up
  addEventListener('pageshow', (e) => {
    if (!e.persisted || man() === came) return;
    if (/^\/help(\/|$)/.test(location.pathname)) empty(true); else if (location.pathname !== '/') startAgain(); else empty(true);
  });
}
