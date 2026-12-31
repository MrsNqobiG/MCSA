// @ts-check
// F900. A page that sends the phone somewhere else by itself (a log-out in another tab, another man who is here now) waits while he is on his way
// to help: a link to the help page may take a while to open on a weak line, and opening another page meanwhile would call it off.
// While it waits nothing of the man who was here can be read: only Help and the numbers stand there.
import { crisisLines } from '$lib/generated/crisis-lines';

const WAIT_MS = 30_000; // help, or the page he goes to, that has not opened by then is not coming
let pressed = -Infinity, /** @type {MouseEvent | null} */ press = null;
if (typeof window !== 'undefined') addEventListener('click', (e) => {
  const a = e.target instanceof Element ? /** @type {HTMLAnchorElement | null} */ (e.target.closest('a[href]')) : null;
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self')) return; // it opens in another tab, or is saved: this page stays
  if (/^(tel|sms):/.test(a.getAttribute('href') ?? '')) return; // a call: the page stays, and so does what was on its way
  const help = /^\/help([/?#]|$)/.test(a.getAttribute('href') ?? '');
  pressed = help ? performance.now() : -Infinity; press = help ? e : null; // another link after it: that is where he goes now
}, true);

const onHelp = () => /^\/help(\/|$)/.test(location.pathname);
/** a press that a script has stopped opens nothing */
const onHisWay = () => performance.now() - pressed < WAIT_MS && !press?.defaultPrevented;

/** the page as it is until the next one opens: no name, no words, nothing of his. @param {string} [on] where MCSA opens, if that page does not come by itself */
function cover(on) {
  document.body.style.visibility = '';
  if (document.getElementById('on-the-way')) return;
  const main = document.createElement('main'), h = document.createElement('h1');
  main.id = 'on-the-way'; h.textContent = 'Talk to someone now'; h.tabIndex = -1;
  Object.assign(main.style, { boxSizing: 'border-box', minHeight: '100vh', padding: '16px', background: 'var(--t-surface)', color: 'var(--t-text)', font: '18px/1.4 system-ui, sans-serif' }); h.style.fontSize = '1.4em';
  const link = (/** @type {string} */ href, /** @type {string} */ text) => {
    const a = document.createElement('a'); a.href = href; a.textContent = text; a.rel = 'noopener noreferrer';
    Object.assign(a.style, { display: 'block', padding: '12px', margin: '8px 0', minHeight: '24px', border: '2px solid var(--t-text)', borderRadius: '12px', color: 'var(--t-text)', fontWeight: '700' }); return a;
  };
  main.append(h, ...crisisLines.map((l) => link(l.href, `${l.name}: ${l.number}`)), link('/help', 'I need help now'), ...(on ? [link(on, 'Open MCSA')] : []));
  document.title = 'Help'; document.body.replaceChildren(main); h.focus({ preventScroll: true }); scrollTo(0, 0);
}

let next = /** @type {(() => unknown) | null} */ (null), last = next, left = -Infinity;
/** F902. The next page may be slow or never come, and what stands here is not for whoever is at the phone now: out of sight at once, and after a second help and the
 *  numbers, so that nobody is left with an empty screen. @param {() => unknown} go */
function leave(go) {
  left = performance.now(); last = go;
  if (go() === false) { left = -Infinity; last = null; return; }
  document.body.style.visibility = 'hidden'; setTimeout(() => { if (last) cover('/'); }, 1000);
}
if (typeof window !== 'undefined') {
  addEventListener('online', () => { if (last && !onHisWay()) leave(last); }); // the one ask never came: with signal it is asked again
  // brought back whole by the Back button: seen again, unless somebody else is here now (private-store.js asks after this)
  addEventListener('pageshow', (e) => { if (!e.persisted || !last) return; if (document.getElementById('on-the-way')) { leave(last); return; } last = null; left = -Infinity; document.body.style.visibility = ''; });
}
function look() {
  if (onHelp()) setTimeout(look, 500); // nothing takes him off a help page
  else if (onHisWay()) { cover(); setTimeout(look, 500); }
  else { const go = next; next = null; if (go) leave(go); }
}
/** Leaves once, however many things ask for it: a second load calls off the first, and in Chromium the tab can die of it. @param {() => unknown} go opens the other page; false: he may stay after all */
export function leavePage(go) {
  if (performance.now() - left < WAIT_MS) return; // it is leaving already
  const waits = next !== null; next = go; if (!waits) look();
}
