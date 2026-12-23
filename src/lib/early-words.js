// @ts-check
/**
 * L747: the server's page shows a message box before the app has started, and on a slow phone he can already be typing in
 * it. Starting the app used to wipe those words. Call this while the screen's script first runs, before the box is redrawn.
 * @param {string} box  a selector for the box
 * @returns {string} what he has typed so far; '' on the server, and when he came to the screen inside the app
 */
export function earlyWords(box) {
  if (typeof document === 'undefined') return '';
  return /** @type {HTMLInputElement | null} */ (document.querySelector(box))?.value ?? '';
}
