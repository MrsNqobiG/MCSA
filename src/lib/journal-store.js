/**
 * journal-store.js — L430, his journal kept ENCRYPTED on this phone (Better Me Journal spec §4). The storage itself is
 * private-store.js (also used by his goals); this file is the journal's shape. Nothing is ever sent.
 */
import { privateStore } from './private-store.js';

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
const drafts = async () => (await store.list()).records.filter((r) => r.value.draft);
/** What he was writing when he left without saving (BM-11 "draft kept"). @returns {Promise<Draft | null>} */
export async function loadDraft() {
  const d = (await drafts()).at(-1)?.value;
  return d ? { prompt: typeof d.prompt === 'string' ? d.prompt : null, text: String(d.text) } : null;
}
/** @type {Promise<unknown>} */
let writing = Promise.resolve();
/** Keep his unsaved words, or forget them (null). One at a time, in order, so an older draft never lands last. @param {Draft | null} d */
export function keepDraft(d) {
  const job = writing.then(async () => {
    const old = await drafts();
    if (d?.text.trim()) {
      const value = { draft: true, prompt: d.prompt, text: d.text };
      if (old[0]) await store.update(old[0].id, () => value); else await store.add(value);
    }
    for (const r of old.slice(d?.text.trim() ? 1 : 0)) await store.remove(r.id);
  });
  writing = job.catch(() => {});
  return job;
}

/** Delete one entry. @param {number} id */
export const deleteEntry = (id) => store.remove(id);
