/**
 * kept-form.ts — F503 (operator, 30 Dec 2026: "Keep them encrypted"): a long form he is filling in, kept on his phone until MCSA has it.
 * In the same encrypted store as his other unfinished words (box-drafts.js), one per form, gone at log-out. `version` is what the form
 * started from: words from before somebody changed it are offered, never put back by themselves.
 */
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-drafts');
export type Fields = [string, string][];
export type KeptForm = { form: string; version: number; fields: Fields; at: number };
const of = async (form: string) => (await store.list()).records.filter((r) => r.value.form === form);

export const loadForm = async (form: string): Promise<KeptForm | null> => ((await of(form)).at(-1)?.value as KeptForm | undefined) ?? null;
/** null: forget it. In turn, so an older write never lands last. */
export const keepForm = (form: string, version: number, fields: Fields | null): Promise<void> => inTurn('mcsa-drafts', async () => {
  const old = await of(form);
  if (fields) await store.add({ form, version, fields, at: Date.now() } satisfies KeptForm);
  for (const r of old) await store.remove(r.id);
});
