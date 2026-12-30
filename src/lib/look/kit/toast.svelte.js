// K1: one-line toasts that say what happened ("Saved", "Couldn't send. Tap to try again"). Bits UI has none, so this is
// ours: a polite live region, at most three on screen, each gone after 4 s (10 s with a step to take, F217). It never leaves
// under his finger, his pointer or his keyboard focus: the time starts again when he moves off it (hold / go). Never used for
// help, crisis or a distress reply: those are always on the page itself, never a message that disappears.
/** @typedef {{ id: number, text: string, kind: 'done' | 'error' | 'info', action?: { label: string, run: () => void } }} Toast */
let seq = 0;
/** @type {Toast[]} */
export const toasts = $state([]);
/** @param {string} text @param {{ kind?: Toast['kind'], action?: Toast['action'] }} [o] */
export function toast(text, o = {}) {
  const t = { id: ++seq, text, kind: o.kind ?? 'info', action: o.action };
  toasts.push(t);
  if (o.action) back.set(t.id, document.activeElement);
  if (toasts.length > 3) dismiss(toasts[0].id);
  go(t.id);
  return t.id;
}
/** what each one's clock is, and where he was when it came @type {Map<number, ReturnType<typeof setTimeout>>} */
const clocks = new Map();
/** @type {Map<number, Element | null>} */
const back = new Map();
/** @param {number} id */
export function hold(id) { clearTimeout(clocks.get(id)); }
/** @param {number} id */
export function go(id) {
  hold(id);
  const t = toasts.find((x) => x.id === id);
  if (t) clocks.set(id, setTimeout(() => dismiss(id), t.action ? 10_000 : 4000));
}
/** He pressed the step: it goes away, and he is back where he was, not at the top of the page. @param {Toast} t */
export function take(t) {
  const was = back.get(t.id);
  dismiss(t.id);
  if (was instanceof HTMLElement && was.isConnected) was.focus({ preventScroll: true });
  t.action?.run();
}
/** @public part of the kit's toast API (index.js) @param {number} id */
export function dismiss(id) {
  hold(id); clocks.delete(id); back.delete(id);
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
}
