// K1: forms through Superforms. The server validates with the project's zod schema (src/lib/server/forms.ts) and sends
// the errors back; the client does NOT ship zod (measured 13 Dec: +23 KB gz for early feedback a man on prepaid data
// pays for on every form). Screens call kitForm(), never superForm() directly (tests/unit/ui-kit.test.ts), so every form
// gets the same honest states: idle → waiting → done or a plain error, and no double send.
import { superForm } from 'sveltekit-superforms';

/**
 * @template {Record<string, unknown>} T
 * @param {import('sveltekit-superforms').SuperValidated<T>} data from the server load / action
 * @param {{ onDone?: () => void, onNoAnswer?: () => void }} [o] onNoAnswer: the page says it, and keeps what he typed; without it the error page takes its place
 */
export function kitForm(data, o = {}) {
  const f = superForm(data, {
    dataType: 'form', // plain form posts: works before JavaScript loads, and with the existing CSRF origin check
    resetForm: false,
    multipleSubmits: 'prevent', // a double tap can't send twice
    delayMs: 300, // "Sending…" only shows when it is really taking a moment
    timeoutMs: 15000, // every network call has an explicit timeout (CLAUDE.md §4)
    taintedMessage: null,
    ...(o.onNoAnswer ? { onError: () => o.onNoAnswer?.(), applyAction: /** @type {const} */ ('never') } : {}), // 'never': reading the page again ("Check now") leaves what he typed; the server's answer to a send still counts
    onUpdated: ({ form }) => { if (form.valid) o.onDone?.(); }
  });
  return f;
}
