// L1118: is this phone still deleting what the last log-out left in these stores? Then they stay shut for a moment, and that is the
// reason to give. It only looks: private-wipe.js writes `mcsa.left.<store>` and takes it away.
import { slotName, whose } from './private-wipe.js';
/** ⟦COPY-UNREVIEWED⟧ never whose log-out, nor what is being cleared */
export const STILL_CLEARING = 'This phone is still finishing the last log-out. Try again in a moment.';
/** @param {...string} stores private stores, as named in PRIVATE_DBS */
export function stillClearing(...stores) {
  try { const { now } = whose(); return stores.some((s) => localStorage.getItem('mcsa.left.' + slotName(s, now)) !== null); } catch { return false; }
}
