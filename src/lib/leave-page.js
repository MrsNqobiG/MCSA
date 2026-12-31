// @ts-check
// F900. A page that sends the phone somewhere else by itself (a log-out in another tab, another man who is here now) waits while he is on his way
// to help: a link to the help page may take a while to open on a weak line, and opening another page meanwhile would call it off.
// While it waits nothing of the man who was here can be read: only Help and the numbers stand there.
import { crisisLines } from '$lib/generated/crisis-lines';

const WAIT_MS = 30_000; // help that has not opened by then is not coming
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

/** the page as it is until help opens: no name, no words, nothing of his */
function cover() {
  if (document.getElementById('on-the-way')) return;
  const main = document.createElement('main'), h = document.createElement('h1');
  main.id = 'on-the-way'; h.textContent = 'Talk to someone now'; h.tabIndex = -1;
  Object.assign(main.style, { boxSizing: 'border-box', minHeight: '100vh', padding: '16px', background: 'var(--t-surface)', color: 'var(--t-text)', font: '18px/1.4 system-ui, sans-serif' }); h.style.fontSize = '1.4em';
  const link = (/** @type {string} */ href, /** @type {string} */ text) => {
    const a = document.createElement('a'); a.href = href; a.textContent = text; a.rel = 'noopener noreferrer';
    Object.assign(a.style, { display: 'block', padding: '12px', margin: '8px 0', minHeight: '24px', border: '2px solid var(--t-text)', borderRadius: '12px', color: 'var(--t-text)', fontWeight: '700' }); return a;
  };
  main.append(h, ...crisisLines.map((l) => link(l.href, `${l.name}: ${l.number}`)), link('/help', 'I need help now'));
  document.title = 'Help'; document.body.replaceChildren(main); h.focus({ preventScroll: true }); scrollTo(0, 0);
}

let next = /** @type {(() => unknown) | null} */ (null), left = -Infinity;
function look() {
  if (onHelp()) setTimeout(look, 500); // nothing takes him off a help page
  else if (onHisWay()) { cover(); setTimeout(look, 500); }
  else { const go = next; next = null; if (go?.() !== false) left = performance.now(); }
}
/** Leaves once, however many things ask for it. @param {() => unknown} go opens the other page; false: he may stay after all */
export function leavePage(go) {
  if (performance.now() - left < 5000) return; // it is leaving already: a second load would call off the first
  const waits = next !== null; next = go; if (!waits) look();
}
