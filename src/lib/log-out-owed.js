/** F42 (N38): what a log-out still has to do, written down before it starts, so closing the app or losing signal never undoes it.
 *  'o': the server has not said his sign-in ended. 'w': this phone is not cleared yet. No name, nothing of his. */
const OUT = 'mcsa.out.v1';
const NAMED = 'mcsa_named='; // the server sets it at each new sign-in (/signin/next): then this log-out is not that man's

/** @param {'o' | 'w'} what */
export function owes(what) {
  try {
    const v = localStorage.getItem(OUT);
    if (v && document.cookie.includes(NAMED)) { if (v.includes('w')) localStorage.setItem(OUT, 'w'); else localStorage.removeItem(OUT); return what === 'w' && v.includes('w'); } // the clearing is still owed: he was told it goes
    return !!v?.includes(what);
  } catch { return false; } // storage is blocked: nothing could be written down
}
/** @param {string} what */
export function owe(what) {
  try {
    if (!what) { localStorage.removeItem(OUT); return; }
    localStorage.setItem(OUT, what);
    if (what.includes('o')) document.cookie = `${NAMED}; path=/; max-age=0; secure; samesite=strict`; // one from the sign-in he is ending now
  } catch { /* storage is blocked */ }
}

/** whose stores these are (private-store.js reads and writes it) */
export const WHOSE = 'mcsa.whose.v1';
/** L794: the clearing still owed is an earlier man's, and another man is here now: only what the first one left may go (clearEarlier),
 *  never the whole phone. False once the man here asks to log out himself (leavingMan), and where it cannot be told. */
export function earlierMans() {
  try { const w = JSON.parse(localStorage.getItem(WHOSE) ?? 'null'); return !!(w?.begun && !w.out && w.men?.[w.now]); } catch { return false; }
}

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
