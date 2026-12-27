/**
 * striving-store.js — N98 (L1108): the picks that could say something about his health or faith, and his own words, ENCRYPTED on
 * this phone beside his goals (so log-out and deletion wipe them with those). Nothing here is ever sent.
 */
import { privateStore } from './private-store.js';

const store = privateStore('mcsa-goals');
/** @typedef {{ picks: string[], own: string }} OnPhone */

const rows = async () => (await store.list()).records.filter((r) => r.value?.kind === 'striving');
/** @returns {Promise<OnPhone>} */
export async function onPhone() {
  const v = (await rows())[0]?.value;
  return { picks: Array.isArray(v?.picks) ? v.picks : [], own: String(v?.own ?? '') };
}
/** @param {OnPhone} o */
export async function keepOnPhone(o) {
  const [first, ...more] = await rows();
  for (const r of more) await store.remove(r.id);
  if (!o.picks.length && !o.own) { if (first) await store.remove(first.id); }
  else if (first) await store.update(first.id, () => ({ kind: 'striving', ...o }));
  else await store.add({ kind: 'striving', ...o });
}
