/** ⟦COPY-UNREVIEWED⟧ */
export const NO_ANSWER = "We can't tell if that was saved. What you typed is still here. Check before you send it twice.";
/** for a form that is only a button ⟦COPY-UNREVIEWED⟧ */
export const NO_ANSWER_BUTTON = "We can't tell if that was saved. Check before you press it again.";
export const CHECKING = 'Checking…', STILL_NONE = 'Still no answer. What you see here may be old. Try again later.', CHECKED = 'Checked. What you see here is up to date.'; // ⟦COPY-UNREVIEWED⟧
const WAIT_MS = 15_000;
export const SENDING = 'Sending…'; // ⟦COPY-UNREVIEWED⟧
/** the forms whose answer is still to come @type {WeakSet<HTMLFormElement>} */
const going = new WeakSet();
/**
 * For `use:enhance`: a form that got no answer keeps the page and what he typed, and says so. SvelteKit's own way is its error page in place
 * of this one, and his words gone. No answer in 15 seconds counts as none (a stalled line can take minutes to say so). Every answer of ours goes
 * on as usual. One form sends once at a time. @param {(line: string) => void} say @param {string} [line] @param {(on: boolean) => void} [sending] on its way, or no longer
 */
export const keepWords = (say, line = NO_ANSWER, sending = () => {}) => (/** @type {{ controller: AbortController, formElement: HTMLFormElement, cancel: () => void }} */ { controller, formElement, cancel }) => {
  if (going.has(formElement)) { cancel(); return; } // pressed twice: the first is still on its way
  const end = () => { clearTimeout(t); going.delete(formElement); sending(false); };
  going.add(formElement); say(''); sending(true);
  const t = setTimeout(() => { end(); say(line); controller.abort(); }, WAIT_MS); // stopped this way, the answer below never comes
  return async (/** @type {{ result: { type: string }, update: () => Promise<void> }} */ { result, update }) => { end(); if (result.type === 'error') say(line); else await update(); };
};
/** "Check now": MCSA is asked first, and only when it answers is the page read again, so a line that is still down never costs him his words.
 *  @param {(line: string) => void} say @param {() => Promise<unknown>} readAgain false: the page came, but not what he asked about */
export async function checkNow(say, readAgain) {
  say(CHECKING);
  try {
    const r = await fetch(location.href, { signal: AbortSignal.timeout?.(WAIT_MS) });
    if (!r.ok) throw new Error('not answered');
    say(await readAgain() === false ? STILL_NONE : CHECKED);
  } catch { say(STILL_NONE); }
}
