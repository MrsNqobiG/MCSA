/** F42 (N38): what a log-out still has to do, written down before it starts, so closing the app or losing signal never undoes it.
 *  'o': the server has not said his sign-in ended. 'w': this phone is not cleared yet. No name, nothing of his. */
const OUT = 'mcsa.out.v1';
const BY = 'mcsa.out.by';
const NAMED = 'mcsa_named='; // the server sets it at each new sign-in (/signin/next): then this log-out is not that man's

/** @param {'o' | 'w' | 's'} what 's': stopped, because he asked for a person meanwhile (MockupApp.svelte) */
export function owes(what) {
  try {
    const v = localStorage.getItem(OUT);
    if (v === 's' && document.cookie.includes(NAMED)) return false; // stopped, and somebody has signed in: beginClearing (private-wipe.js) sees who
    if (v && document.cookie.includes(NAMED)) { if (v.includes('w')) localStorage.setItem(OUT, 'w'); else localStorage.removeItem(OUT); return what === 'w' && v.includes('w'); } // the clearing is still owed: he was told it goes
    return !!v?.includes(what);
  } catch { return false; } // storage is blocked: nothing could be written down
}
/** Whose note it is: each page that writes one takes the last page's name off it (F316). @param {string} what @param {string} [by] */
export function owe(what, by = '') {
  // first, and by itself: a phone too full to write anything down must still forget who was here (F321). One from the sign-in he is ending now
  if (what.includes('o')) try { for (const c of [NAMED, 'mcsa_here=']) document.cookie = `${c}; path=/; max-age=0; secure; samesite=strict`; } catch { /* no cookies here */ }
  try {
    localStorage.removeItem(BY);
    if (!what) { localStorage.removeItem(OUT); return; }
    localStorage.setItem(OUT, what); if (by) localStorage.setItem(BY, by);
  } catch { /* storage is blocked */ }
}
/** Nobody has written another since. @param {string} by */
export const stillBy = (by) => { try { return !!by && localStorage.getItem(BY) === by; } catch { return false; } };

/** somebody has signed in on this phone since the log-out was written down */
export const someoneNew = () => document.cookie.includes(NAMED);

/** @type {Promise<void> | undefined} */
let going;
/** Ends the sign-in he left behind, if one is owed. Anything that asks who is here waits for this first. @returns {Promise<void>} */
export const settleOut = () => {
  if (!owes('o')) return Promise.resolve();
  return going ??= fetch('/api/auth/signout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) })
    .then((r) => { if (!r.ok) throw new Error('not yet'); owe(owes('w') ? 'w' : ''); })
    .catch(() => { addEventListener('online', settleOut, { once: true }); })
    .finally(() => { going = undefined; });
};
