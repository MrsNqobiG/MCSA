/**
 * journal-store.js — L430, his journal kept ENCRYPTED on this phone (Better Me Journal spec §4). The storage itself is
 * private-store.js (also used by his goals); this file is the journal's shape. Nothing is ever sent.
 */
import { privateStore, wipeAllPrivate } from './private-store.js';

export { wipeAllPrivate };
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
    entries: records.map(({ id, value: p }) => ({ id, at: Number(p.at), prompt: typeof p.prompt === 'string' ? p.prompt : null, text: String(p.text) })),
    unreadable
  };
}

/** Delete one entry. @param {number} id */
export const deleteEntry = (id) => store.remove(id);
