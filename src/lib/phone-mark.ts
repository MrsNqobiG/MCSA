/**
 * phone-mark.ts — this phone's signed-in life: a random marker, on this phone only, that log-out clears (private-store.js).
 * Take it before asking the server who he is: the answer counts only if the marker is still the same when it comes, so
 * nobody logged out in between. On its own, so Home can take it before the stores are loaded (G94).
 */
const MARK = 'mcsa.journal.mark.v1';
/** There while the marker was only made to ask a question: who is still asking, and since when. Not there: the marker is somebody's and stays. */
const ASKING = 'mcsa.journal.mark.asking.v1', GIVEN_UP = 60_000; // every question ends in 12 s, or with its page; one older than this is a page the phone stopped
const phone = <T>(job: () => T, blocked: T): T => { try { return job(); } catch { return blocked; } };
const asking = (): Record<string, number> | null => phone(() => JSON.parse(localStorage.getItem(ASKING) ?? 'null'), null);
export const marked = (): string | null => phone(() => localStorage.getItem(MARK), null);
/** The marker for keeping something, or for a page that is his alone: from here on no question takes it away, in any tab. */
export const mark = (): string | null => {
  phone(() => { if (!marked()) localStorage.setItem(MARK, crypto.randomUUID()); localStorage.removeItem(ASKING); }, undefined);
  return marked();
};
/** Ask the server something that says who he is, with the marker he was asked under. A marker made only for questions goes again when the
 *  last of them ends and none said he is signed in: a phone nobody signs in on keeps nothing (ON-07: under 18). Several can be out at once,
 *  here and in other tabs: a late "nobody" never takes the marker from a man who has signed in, or is just signing in, under it. */
export async function under<T>(ask: () => Promise<T>, signedIn: (answer: T) => unknown): Promise<[T, string | null]> {
  const me = phone(() => crypto.randomUUID() as string, '');
  phone(() => {
    if (!marked()) { localStorage.setItem(ASKING, '{}'); localStorage.setItem(MARK, crypto.randomUUID()); }
    const all = asking();
    if (all) localStorage.setItem(ASKING, JSON.stringify({ ...all, [me]: Date.now() }));
  }, undefined);
  const at = marked();
  const end = (his: boolean) => {
    const all = asking();
    if (all?.[me] && marked() === at) phone(() => { // not after a log-out, nor twice: what is there now is not ours
      const left = Object.entries(all).filter(([id, since]) => id !== me && Date.now() - since < GIVEN_UP);
      if (his) localStorage.removeItem(ASKING);
      else if (left.length) localStorage.setItem(ASKING, JSON.stringify(Object.fromEntries(left)));
      else { localStorage.removeItem(MARK); localStorage.removeItem(ASKING); }
    }, undefined);
  };
  const gone = () => end(false); // the page goes, and its question with it
  phone(() => addEventListener('pagehide', gone), undefined);
  let his = false;
  try { const answer = await ask(); his = !!signedIn(answer); return [answer, at]; }
  finally { phone(() => removeEventListener('pagehide', gone), undefined); end(his); }
}
