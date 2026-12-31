// K1: forms through Superforms. The server validates with the project's zod schema (src/lib/server/forms.ts) and sends
// the errors back; the client does NOT ship zod (measured 13 Dec: +23 KB gz for early feedback a man on prepaid data
// pays for on every form). Screens call kitForm(), never superForm() directly (tests/unit/ui-kit.test.ts), so every form
// gets the same honest states: idle → waiting → done or a plain error, and no double send.
import { superForm } from 'sveltekit-superforms';
import { onDestroy } from 'svelte';

/** no answer in this time counts as none: a stalled line can take minutes to say so (as in $lib/keep-words.js) */
const WAIT_MS = 15_000;

/**
 * @template {Record<string, unknown>} T
 * @param {import('sveltekit-superforms').SuperValidated<T>} data from the server load / action
 * @param {{ onDone?: () => void, onNoAnswer?: () => void }} [o] onNoAnswer: the page says it, and keeps what he typed; without it the error page takes its place
 */
export function kitForm(data, o = {}) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let t;
  const answered = () => clearTimeout(t);
  onDestroy(answered);
  const f = superForm(data, {
    dataType: 'form', // plain form posts: works before JavaScript loads, and with the existing CSRF origin check
    resetForm: false,
    multipleSubmits: 'prevent', // a double tap can't send twice
    delayMs: 300, // "Sending…" only shows when it is really taking a moment
    timeoutMs: WAIT_MS + 5000, // only what the form shows; it stops nothing. The timer below does (CLAUDE.md §4: every network call has an explicit timeout). Longer than that one: a form this one has marked can't be taken back
    taintedMessage: null,
    ...(o.onNoAnswer ? {
      onSubmit: (/** @type {{ controller: AbortController, cancel: () => void }} */ s) => { answered(); t = setTimeout(() => { s.controller.abort(); s.cancel(); o.onNoAnswer?.(); }, WAIT_MS); }, // stopped this way no answer comes any more, and the button can be pressed again
      onResult: answered,
      onError: () => { answered(); o.onNoAnswer?.(); }, applyAction: /** @type {const} */ ('never')
    } : {}), // 'never': reading the page again ("Check now") leaves what he typed; the server's answer to a send still counts
    onUpdated: ({ form }) => { if (form.valid) o.onDone?.(); }
  });
  return f;
}
