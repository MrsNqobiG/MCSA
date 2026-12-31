// @ts-check
// A page that sends the phone somewhere else by itself (a log-out in another tab, another man who is here now) waits while he is on his way to
// help: a link to the help page may take a while to open on a weak line, and opening another page meanwhile would call it off.
const WAIT_MS = 30_000; // help that has not opened by then is not coming; the browser has shown him that itself
let pressed = -Infinity;
if (typeof window !== 'undefined') addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('a[href^="/help"]')) pressed = performance.now(); }, true);

/** on his way to a help page, or on one: nothing takes him off it @returns {boolean} */
export const toHelp = () => performance.now() - pressed < WAIT_MS || /^\/help(\/|$)/.test(location.pathname);

/** @param {() => void} go opens the other page */
export function leavePage(go) {
  if (toHelp()) setTimeout(() => leavePage(go), 500); else go();
}
