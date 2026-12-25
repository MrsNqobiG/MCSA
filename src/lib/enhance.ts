import { deserialize, enhance as kit, type SubmitFunction } from '$app/forms';

/**
 * F215 (N80, X-05): `use:enhance` for every form. The framework's own has no time limit, and when nothing gets through it swaps the
 * page for the error page, with what he typed gone.
 * - It gives up after 15 seconds, on its own clock. Safari calls every request that is given up "aborted", whatever the reason (Chrome and
 *   Firefox pass the reason on), and the framework says nothing after an abort: on an iPhone the button would wait for ever.
 * - No answer: he stays where he is, with what he filled in, and reads this line in the form. A page that says it in its own words (it looks at
 *   `result.type === 'error'` and does not call `update`) keeps doing so.
 * Nobody knows if it went through, so the line never says "not sent": the server must take the same press twice.
 */
export const WAIT = 15_000;
export const NO_ANSWER = "MCSA didn't answer, so we don't know if it went through. What you filled in is still here. Press it again when you have signal.";

type Over = Parameters<Exclude<Awaited<ReturnType<SubmitFunction>>, void>>[0];
type ActionResult = Over['result'];

export const enhance: typeof kit = (form, submit) => kit(form, async (input) => {
  form.querySelector('[data-no-answer]')?.remove();
  let stopped = false;
  const after = await submit?.({ ...input, cancel: () => { stopped = true; input.cancel(); } });
  if (stopped) return;
  let over = false;
  const end = async (o: Omit<Over, 'update'>, go?: Over['update']) => {
    if (over) return;
    over = true; clearTimeout(t);
    const update: Over['update'] = async (how) => {
      if (go && o.result.type !== 'error') return go(how);
      const p = document.createElement('p');
      p.dataset.noAnswer = ''; p.className = 'err'; p.setAttribute('role', 'alert'); p.textContent = NO_ANSWER;
      form.append(p);
    };
    await (after ? after({ ...o, update } as Parameters<typeof after>[0]) : update());
  };
  const t = setTimeout(() => {
    void end({ formData: input.formData, formElement: input.formElement, action: input.action, result: { type: 'error', error: { message: 'No answer' } } as Over['result'] });
    input.controller.abort();
  }, WAIT);
  return (o) => end(o as Over, o.update);
});

/** The form kit's own send (Superforms can't be told about a time limit): the same request the framework makes, and an honest "error" when nothing comes back. */
export async function post(action: URL, body: FormData): Promise<ActionResult> {
  try {
    const res = await fetch(action, { method: 'POST', body, cache: 'no-store', headers: { accept: 'application/json', 'x-sveltekit-action': 'true' }, signal: AbortSignal.timeout(WAIT) });
    const result = deserialize(await res.text());
    if (result.type === 'failure' || result.type === 'error') result.status = res.status;
    return result;
  } catch { return { type: 'error', error: { message: 'No answer' } } as ActionResult; }
}
