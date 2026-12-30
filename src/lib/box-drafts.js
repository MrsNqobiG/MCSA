/**
 * box-drafts.js — F124 (X-02): the words a man was writing in a box that sends (a win, a shoutout, a reply), kept
 * ENCRYPTED on his phone until they are sent or he clears the box, so going back never loses them. The storage is
 * private-store.js, the same as his journal's unsaved words; Log out wipes it with the rest (PRIVATE_DBS).
 * Nothing here is ever sent. Shown and kept only once `hisPhone` (his-phone.js, F141) has said he is the man here: a
 * visitor's words are never written down, and he never sees another man's.
 */
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-drafts');
/** the longest text kept for one box; longer than any box that sends */
const MAX = 4000;
/** a box's name: letters, digits and a few marks only, so one box can never read another's @param {string} box */
const named = (box) => { if (!/^[a-z0-9:_-]{1,96}$/i.test(box)) throw new Error('bad box name'); return box; };

/** The words' last try to go: what was sent and its reference, so the same words sent again land once (client-ref.js). @typedef {{ key: string, ref: string }} Tried */

/** What he left in this box, or null. Never makes the store. @param {string} box @param {boolean} his hisPhone's answer @returns {Promise<{ text: string, tried: Tried | null } | null>} */
export async function loadBox(box, his) {
  named(box);
  if (!his) return null;
  const v = (await store.list()).records.filter((r) => r.value.box === box).at(-1)?.value;
  if (!v || typeof v.text !== 'string' || !v.text) return null;
  const t = /** @type {Tried | undefined} */ (v.tried);
  return { text: v.text, tried: typeof t?.key === 'string' && typeof t.ref === 'string' ? { key: t.key, ref: t.ref } : null };
}

/**
 * Keep what is in this box, or forget it (empty or null). In turn, so an older write never lands last.
 * @param {string} box @param {string | null} text @param {boolean} his hisPhone's answer @param {Tried | null} [tried]
 * @returns {Promise<'kept' | 'none' | 'not_his'>}
 */
export const keepBox = (box, text, his, tried = null) => inTurn('mcsa-drafts', async () => {
  named(box);
  if (!his) return 'not_his'; // nothing is written, and nothing of his is taken away
  const words = typeof text === 'string' && text.trim() ? text.slice(0, MAX) : '';
  const old = (await store.list()).records.filter((r) => r.value.box === box);
  for (const r of old.slice(words ? 1 : 0)) await store.remove(r.id).catch(() => {});
  if (!words) return 'none';
  const value = { box, text: words, at: Date.now(), ...(tried ? { tried } : {}) };
  try { if (old[0]) { await store.update(old[0].id, () => value); return 'kept'; } }
  catch (e) { if (/** @type {Error} */ (e).message !== 'gone') throw e; }
  await store.add(value);
  return 'kept';
});
