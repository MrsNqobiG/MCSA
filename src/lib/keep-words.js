/** ⟦COPY-UNREVIEWED⟧ */
export const NO_ANSWER = "We can't tell if that was saved. What you typed is still here. Load this page again to see before you send it twice.";
/**
 * For `use:enhance`: a form that got no answer keeps the page and what he typed, and says so. SvelteKit's own way is its error page in place
 * of this one, and his words gone. Every answer of ours goes on as usual. @param {(line: string) => void} say
 */
export const keepWords = (say) => () => {
  say('');
  return async (/** @type {{ result: { type: string }, update: () => Promise<void> }} */ { result, update }) => { if (result.type === 'error') say(NO_ANSWER); else await update(); };
};
