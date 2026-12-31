import { NO } from './private-wipe.js';

/**
 * Which kept help requests he said "No, delete it" to, written down on the phone until each one is gone from it. The phone's queue can fail to delete one, and he can
 * close the app before a later try does: without this the next page would not know, and the request could go as his after all. Only the request's own random
 * reference is kept: no name, no time, no word of his. It lives as long as the queue does: a log-out that deletes the queue takes this too (private-wipe.js).
 * Limit: where the phone keeps no settings at all (storage is blocked), his no lasts only while the page is open, and he is told.
 */
const MOST = 20;
/** @returns {string[]} */
const read = () => { try { const all = JSON.parse(localStorage.getItem(NO) ?? '[]'); return Array.isArray(all) ? all.filter((r) => typeof r === 'string') : []; } catch { return []; } };
/** @param {string[]} refs @returns {boolean} it is written down */
const write = (refs) => { try { if (refs.length) localStorage.setItem(NO, JSON.stringify(refs)); else localStorage.removeItem(NO); return true; } catch { return false; } };
/** @param {string | undefined} ref @returns {boolean} */
export const saidNo = (ref) => read().includes(/** @type {string} */ (ref));
/** @param {string | undefined} ref @returns {boolean} false: it could not be written down, so only this page knows */
export const noteNo = (ref) => ref !== undefined && write([...read().filter((r) => r !== ref), ref].slice(-MOST));
/** The phone was read: what is gone from it needs no note. One refused on this page keeps its note, since its copy may still be on its way to the phone.
 *  @param {string[]} there the references still kept @param {(ref: string) => boolean} here refused on this page */
export const dropNotes = (there, here) => { const all = read(), left = all.filter((r) => there.includes(r) || here(r)); if (left.length < all.length) write(left); };
