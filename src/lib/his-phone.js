/**
 * his-phone.js — F141: may this page show and keep the words a man left on this phone (box-drafts.js)? Asked each time a
 * page with such a box opens. Only the server's answer counts:
 *  - he is signed in: yes, and his own set of stores is opened (private-store.js belongsTo), never the last man's;
 *  - nobody is: no, and the phone forgets that somebody was, so the same page with no signal next says no as well;
 *  - no answer (no signal): yes only where the last real answer on this phone was that he is (was-signed-in.js).
 * The same light question the message pages ask; it changes nothing on the server.
 */
import { belongsTo } from './private-store.js';
import { markNow } from './private-wipe.js';
import { wasSignedIn } from './was-signed-in.js';

/** @returns {Promise<boolean>} */
export async function hisPhone() {
  let r, me;
  const asked = markNow(), wentOut = () => asked !== null && markNow() !== asked; // F156: he may log out in another tab while this is on its way (a log-out clears the marker)
  try {
    r = await fetch('/api/dm/receipts', { cache: 'no-store', signal: AbortSignal.timeout(12_000) });
    if (r.ok) me = (await r.json()).me;
  } catch { return !wentOut() && wasSignedIn(); }
  if (r.status === 401) { await import('./offline-queue.js').then((m) => m.forgetSignedIn()).catch(() => {}); return false; }
  if (typeof me !== 'string' || !me) return wasSignedIn(); // the server could not say
  if (wentOut()) return false;
  try { await belongsTo(me, () => !wentOut()); return !wentOut(); } catch { return false; } // his set can't be told from another man's: nothing is shown
}
