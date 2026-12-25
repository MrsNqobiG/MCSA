/**
 * phone-mark.ts — this phone's signed-in life: a random marker, on this phone only, that log-out clears (private-store.js).
 * Take it before asking the server who he is: the answer counts only if the marker is still the same when it comes, so
 * nobody logged out in between. On its own, so Home can take it before the stores are loaded (G94).
 */
const MARK = 'mcsa.journal.mark.v1';
export const marked = (): string | null => { try { return localStorage.getItem(MARK); } catch { return null; } };
export const mark = (): string | null => { try { if (!marked()) localStorage.setItem(MARK, crypto.randomUUID()); } catch { /* storage is blocked */ } return marked(); };
/** Ask the server something that says who he is, with the marker he was asked under. A marker made only for the question goes
 *  again unless the answer is that he is signed in: a phone nobody signs in on keeps nothing (ON-07: under 18). */
export async function under<T>(ask: () => Promise<T>, signedIn: (answer: T) => unknown): Promise<[T, string | null]> {
  const made = marked() === null, at = mark();
  let his = false;
  try { const answer = await ask(); his = !!signedIn(answer); return [answer, at]; }
  finally { if (made && !his && at && marked() === at) try { localStorage.removeItem(MARK); } catch { /* storage is blocked */ } }
}
