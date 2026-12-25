/**
 * growth-store.js — F16: the tools he used and whether each helped, and his solo challenges, on this phone only, encrypted
 * (private-store.js). Nothing is sent. Not kept: how he feels after a tool, his note, and anything opened from the
 * heavy-day card (the device storage policy, docs/gate0/05, still has to be changed for the first two).
 */
import { sameFinish } from './better-man-tools.js';
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-growth');
/** @typedef {import('./better-man-tools.js').ToolUse} ToolUse */
/** @typedef {import('./better-man-tools.js').Solo} Solo */
/** @template T @param {() => Promise<T>} job two quick taps, or two tabs, never undo each other */
const turn = (job) => inTurn('mcsa-growth', job);
/** @typedef {(ToolUse & { kind: 'use' }) | (Solo & { kind: 'solo' }) | { kind: 'patterns-on' }} Row */
/** @returns {Promise<{ id: number, value: Row }[]>} */
const rows = async () => /** @type {{ id: number, value: Row }[]} */ (/** @type {unknown} */ ((await store.list()).records));

/** `unreadable`: records this phone can no longer open; they go at log-out. @returns {Promise<{ uses: ToolUse[], solos: Solo[], patternsOn: boolean, unreadable: number }>} */
export async function loadGrowth() {
  const { records, unreadable } = await store.list();
  const all = records.map((r) => /** @type {Row} */ (/** @type {unknown} */ (r.value)));
  try { localStorage.removeItem('mcsa.solo-challenge.v1'); } catch { /* the plain-text progress from before F16 */ }
  return { unreadable, uses: all.filter((v) => v.kind === 'use'), solos: all.filter((v) => v.kind === 'solo'), patternsOn: all.some((v) => v.kind === 'patterns-on') };
}
/** He finished a tool. @param {string} tool @param {string | undefined} helped @param {number} at */
export const keepUse = (tool, helped, at) => turn(async () => {
  const use = { kind: 'use', tool, at, ...(helped ? { helped } : {}) };
  const last = (await rows()).filter((r) => r.value.kind === 'use').at(-1);
  if (last?.value.kind === 'use' && sameFinish(last.value, use)) { if (helped) await store.update(last.id, (v) => ({ ...v, helped })); }
  else await store.add(use);
});
/** Forget every tool he used; his challenges stay. */
export const forgetUses = () => turn(async () => { for (const r of await rows()) if (r.value.kind === 'use') await store.remove(r.id); });
/** @param {boolean} on */
export const setPatterns = (on) => turn(async () => {
  const had = (await rows()).filter((r) => r.value.kind === 'patterns-on');
  if (on && !had.length) await store.add({ kind: 'patterns-on' });
  if (!on) for (const r of had) await store.remove(r.id);
});
/** Change one challenge as it is stored now. @param {string} id @param {(c: Solo | null) => Solo | null} change @returns {Promise<Solo | null>} */
export const changeSolo = (id, change) => turn(async () => {
  const r = (await rows()).find((x) => x.value.kind === 'solo' && x.value.id === id);
  const next = change(r?.value.kind === 'solo' ? r.value : null);
  if (!next) return null;
  const value = { ...next, kind: 'solo', id };
  if (r) await store.update(r.id, () => value); else await store.add(value);
  return next;
});
