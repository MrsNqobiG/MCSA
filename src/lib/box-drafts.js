/**
 * box-drafts.js — F124 (X-02): the words a man was writing in a box that sends (a win, a shoutout, a reply), kept
 * ENCRYPTED on his phone until they are sent or he clears the box, so going back never loses them. The storage is
 * private-store.js, the same as his journal's unsaved words; Log out wipes it with the rest (PRIVATE_DBS).
 * Nothing here is ever sent. Kept only on a phone where a man is signed in (was-signed-in.js): a visitor's words are
 * never written down, so they can never turn up later as another man's.
 */
import { inTurn, privateStore } from './private-store.js';
import { wasSignedIn } from './was-signed-in.js';

const store = privateStore('mcsa-drafts');
/** the longest text kept for one box; longer than any box that sends */
const MAX = 4000;
/** a box's name: letters, digits and a few marks only, so one box can never read another's @param {string} box */
const named = (box) => { if (!/^[a-z0-9:_-]{1,96}$/i.test(box)) throw new Error('bad box name'); return box; };

/** What he left in this box, or null. Never makes the store. @param {string} box @returns {Promise<string | null>} */
export async function loadBox(box) {
  named(box);
  const d = (await store.list()).records.filter((r) => r.value.box === box).at(-1);
  return d && typeof d.value.text === 'string' && d.value.text ? d.value.text : null;
}

/**
 * Keep what is in this box, or forget it (empty or null). In turn, so an older write never lands last.
 * @param {string} box @param {string | null} text @returns {Promise<'kept' | 'none' | 'not_signed_in'>}
 */
export const keepBox = (box, text) => inTurn('mcsa-drafts', async () => {
  named(box);
  const words = typeof text === 'string' && text.trim() ? text.slice(0, MAX) : '';
  if (words && !(await wasSignedIn())) return 'not_signed_in';
  const old = (await store.list()).records.filter((r) => r.value.box === box);
  for (const r of old.slice(words ? 1 : 0)) await store.remove(r.id).catch(() => {});
  if (!words) return 'none';
  const value = { box, text: words, at: Date.now() };
  try { if (old[0]) { await store.update(old[0].id, () => value); return 'kept'; } }
  catch (e) { if (/** @type {Error} */ (e).message !== 'gone') throw e; }
  await store.add(value);
  return 'kept';
});
