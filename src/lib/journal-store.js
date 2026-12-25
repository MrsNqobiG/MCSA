/**
 * journal-store.js — L430, his journal kept ENCRYPTED on this phone (Better Me Journal spec §4). The storage itself is
 * private-store.js (also used by his goals); this file is the journal's shape. Nothing is ever sent.
 */
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-journal');

/** @typedef {{ id: number, at: number, prompt: string | null, text: string }} Entry */

/** Delete the whole journal (only the journal) from this phone. @returns {Promise<boolean>} true once it is gone */
export const wipeJournal = () => store.wipe();

/** Keep one entry, encrypted. @param {{ prompt: string | null, text: string }} e @returns {Promise<number>} its id */
export async function addEntry({ prompt, text }) {
  const body = String(text ?? '');
  if (!body.trim()) throw new Error('empty');
  return store.add({ at: Date.now(), prompt: prompt ?? null, text: body });
}

/** Every entry, decrypted on the phone. @returns {Promise<{ entries: Entry[], unreadable: number }>} */
export async function listEntries() {
  const { records, unreadable } = await store.list();
  return {
    entries: records.filter((r) => !r.value.draft).map(({ id, value: p }) => ({ id, at: Number(p.at), prompt: typeof p.prompt === 'string' ? p.prompt : null, text: String(p.text) })),
    unreadable
  };
}

/** @typedef {{ prompt: string | null, text: string }} Draft */
/** the record this tab's unsaved words are in, so saving in one tab never drops another's @type {number | null} */
let mine = null;
/** What he was writing when he left without saving (BM-11 "draft kept"). @returns {Promise<Draft | null>} */
export async function loadDraft() {
  const d = (await store.list()).records.filter((r) => r.value.draft).at(-1);
  mine = d?.id ?? null;
  return d ? { prompt: typeof d.value.prompt === 'string' ? d.value.prompt : null, text: String(d.value.text) } : null;
}
/** Keep his unsaved words, or forget them (null). In turn, so an older draft never lands last. @param {Draft | null} d */
export const keepDraft = (d) => inTurn('mcsa-journal-draft', async () => {
  if (!d?.text.trim()) {
    if (mine !== null) await store.remove(mine);
    mine = null;
    return;
  }
  const value = { draft: true, prompt: d.prompt, text: d.text };
  try {
    if (mine !== null) { await store.update(mine, () => value); return; }
  } catch (e) { if (/** @type {Error} */ (e).message !== 'gone') throw e; }
  mine = await store.add(value);
});

/** Delete one entry. @param {number} id */
export const deleteEntry = (id) => store.remove(id);
