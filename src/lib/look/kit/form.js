// K1: forms through Superforms. The server validates with the project's zod schema (src/lib/server/forms.ts) and sends
// the errors back; the client does NOT ship zod (measured 13 Dec: +23 KB gz for early feedback a man on prepaid data
// pays for on every form). Screens call kitForm(), never superForm() directly (tests/unit/ui-kit.test.ts), so every form
// gets the same honest states: idle → waiting → done or a plain error, and no double send.
import { superForm } from 'sveltekit-superforms';
import { writable } from 'svelte/store';
import { giveUp } from '$lib/enhance';

/**
 * @template {Record<string, unknown>} T
 * @param {import('sveltekit-superforms').SuperValidated<T>} data from the server load / action
 * @param {{ onDone?: () => void }} [o]
 */
export function kitForm(data, o = {}) {
  // F215: no answer (no signal, or 15 seconds of nothing): the page stays, his words stay, and `lost` lets it say so
  const lost = writable(false);
  /** @type {ReturnType<typeof setTimeout> | undefined} */ let t;
  const f = superForm(data, {
    dataType: 'form', // plain form posts: works before JavaScript loads, and with the existing CSRF origin check
    resetForm: false,
    multipleSubmits: 'prevent', // a double tap can't send twice
    delayMs: 300, // "Sending…" only shows when it is really taking a moment
    onSubmit: ({ controller }) => { lost.set(false); clearTimeout(t); t = giveUp(controller); }, // every network call has an explicit timeout (CLAUDE.md §4)
    onResult: () => clearTimeout(t),
    onError: () => lost.set(true),
    taintedMessage: null,
    onUpdated: ({ form }) => { if (form.valid) o.onDone?.(); }
  });
  return { ...f, lost };
}
