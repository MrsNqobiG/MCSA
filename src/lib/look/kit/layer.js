// L1161: what a sheet and a yes-or-no box do, in our own few lines (it was 20 kB of a library on every phone). The library also switched off
// taps on the whole page behind the box, "I need help now" with it. Here the page behind is only covered, and help stays above the cover.
// tests/e2e/kit-layers.spec.ts holds every one of these on two real pages.

/** the boxes that are open, the newest last: only that one listens @type {HTMLElement[]} */
const boxes = [];
let before = { overflow: '', padding: '' };

/** What the keyboard can land on. Of a set of radio buttons, only the chosen one. @param {HTMLElement} box @returns {HTMLElement[]} */
const stops = (box) => [.../** @type {NodeListOf<HTMLInputElement>} */ (box.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]'))]
  .filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length > 0 && (e.type !== 'radio' || e.checked || !box.querySelector(`input[type="radio"][name="${CSS.escape(e.name)}"]:checked`)));

/** Moves the box, with the wrapper around it, to the end of the page, over everything a screen draws. Keeps the keyboard in it, closes on Escape, holds the page still, and gives the focus back when it goes.
 *  @param {() => void} close @param {boolean} [first] the focus starts on the first thing in it; otherwise on the box, so its question is read out @returns {(box: HTMLElement) => () => void} */
export const layer = (close, first = false) => (box) => {
  const from = /** @type {HTMLElement | null} */ (document.activeElement), body = document.body, top = () => boxes.at(-1) === box, wrap = /** @type {HTMLElement} */ (box.parentElement);
  body.append(wrap); // before the focus: a box that moves loses it
  if (!boxes.length) {
    before = { overflow: body.style.overflow, padding: body.style.paddingRight };
    const bar = innerWidth - document.documentElement.clientWidth; // a computer's scroll bar goes with the scrolling: keep its room
    body.style.overflow = 'hidden'; if (bar > 0) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${bar}px)`;
  }
  boxes.push(box);
  /** @param {boolean} [end] */
  const land = (end) => { const all = stops(box); (all.at(end ? -1 : 0) ?? box).focus({ preventScroll: true }); };
  /** @param {KeyboardEvent} e */
  const key = (e) => {
    if (!top() || e.defaultPrevented || e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = stops(box), at = document.activeElement;
    if (!all.length || at === (e.shiftKey ? all[0] : all.at(-1)) || (e.shiftKey && at === box)) { e.preventDefault(); land(e.shiftKey); }
  };
  /** help is never kept from anybody, by keyboard or by thumb @param {FocusEvent} e */
  const focus = (e) => { const to = /** @type {Element} */ (e.target); if (top() && !box.contains(to) && !to.closest?.('a[href="/help"]')) land(); };
  document.addEventListener('keydown', key); document.addEventListener('focusin', focus);
  if (first) land(); else box.focus({ preventScroll: true });
  return () => {
    document.removeEventListener('keydown', key); document.removeEventListener('focusin', focus);
    boxes.splice(boxes.indexOf(box), 1);
    wrap.remove(); // when his whole page goes (he followed a link in it), nothing else takes away what was moved out of that page
    if (!boxes.length) { body.style.overflow = before.overflow; body.style.paddingRight = before.padding; }
    if (from?.isConnected) from.focus({ preventScroll: true });
  };
};
