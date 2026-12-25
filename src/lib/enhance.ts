import { enhance as kit } from '$app/forms';

/**
 * F215 (N80, X-05): `use:enhance` for every form. The framework's own has no time limit, and when nothing gets through it swaps the
 * page for the error page, with what he typed gone.
 * - It gives up after 15 seconds. TimeoutError and not a plain abort: the framework says nothing after a plain abort, and the button would wait for ever.
 * - No answer: he stays where he is, with what he filled in, and reads this line in the form. A page that says it in its own words (it looks at
 *   `result.type === 'error'` and does not call `update`) keeps doing so.
 * Nobody knows if it went through, so the line never says "not sent": the server must take the same press twice.
 */
export const WAIT = 15_000;
export const NO_ANSWER = "MCSA didn't answer, so we don't know if it went through. What you filled in is still here. Press it again when you have signal.";
export const giveUp = (c: AbortController) => setTimeout(() => c.abort(new DOMException('No answer', 'TimeoutError')), WAIT);

export const enhance: typeof kit = (form, submit) => kit(form, async (input) => {
  form.querySelector('[data-no-answer]')?.remove();
  const t = giveUp(input.controller), after = await submit?.(input);
  return async (o) => {
    clearTimeout(t);
    const update: typeof o.update = async (how) => {
      if (o.result.type !== 'error') return o.update(how);
      const p = document.createElement('p');
      p.dataset.noAnswer = ''; p.className = 'err'; p.setAttribute('role', 'alert'); p.textContent = NO_ANSWER;
      form.append(p);
    };
    await (after ? after({ ...o, update } as Parameters<typeof after>[0]) : update());
  };
});
