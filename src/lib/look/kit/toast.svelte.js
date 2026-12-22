// K1: one-line toasts that say what happened ("Saved", "Couldn't send. Tap to try again"). Bits UI has none, so this is
// ours: a polite live region, at most three on screen, each gone after 4 s (6 s with a step to take). Never used for
// help, crisis or a distress reply: those are always on the page itself, never a message that disappears.
/** @typedef {{ id: number, text: string, kind: 'done' | 'error' | 'info', action?: { label: string, run: () => void } }} Toast */
let seq = 0;
/** @type {Toast[]} */
export const toasts = $state([]);
/** @param {string} text @param {{ kind?: Toast['kind'], action?: Toast['action'] }} [o] */
export function toast(text, o = {}) {
  const t = { id: ++seq, text, kind: o.kind ?? 'info', action: o.action };
  toasts.push(t);
  if (toasts.length > 3) toasts.shift();
  setTimeout(() => dismiss(t.id), o.action ? 6000 : 4000);
  return t.id;
}
/** @param {number} id */
export function dismiss(id) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
}
