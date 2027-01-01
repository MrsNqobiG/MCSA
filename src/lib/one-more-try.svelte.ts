import { attemptTimeoutMs } from '../../config/crisis-retry.v0.json';
import { keptByPath } from './offline-queue.js';
import { saidNo } from './said-no.js';
import { helpRefs } from './waiting-list';

const TICKET = '/api/crisis/tickets';
/**
 * F337, F338 (operator: "Let it complete", "One more try first", "No, deletion waits", "Ask him"): a request for a person that has not gone gets one more
 * try before a log-out or a deletion, and the try has an end. 'none': nothing was waiting. 'sent': only on MCSA's own yes; 'alone': without his name, so
 * nobody can write back. 'no': MCSA refused it. 'waits': it has not gone. 'ask': this phone cannot say what it keeps, so he is asked.
 */
export type Tried = 'none' | 'sent' | 'alone' | 'no' | 'waits' | 'ask';
/** `open`: this page still has one without an answer; `line`: what the page says of it; `again`: tries now, the kept one too; `no`: did MCSA refuse a kept one */
export type Page = { open: () => boolean; line: () => string; again: () => Promise<unknown>; no: () => boolean };
/** `told`: he has just read here that it has not gone. MCSA answered it since: he hears that, whatever waits now */
export async function oneMoreTry(page: Page, told = false, ms = attemptTimeoutMs + 1000): Promise<Tried> {
  const answer = (): Tried => (page.line().startsWith('sent') ? (['sentNoName', 'sentNoReply'].includes(page.line()) ? 'alone' : 'sent') : 'no');
  if (told && !page.open() && /^(sent|refused)/.test(page.line())) return answer();
  const kept = async () => {
    const q = await Promise.race([keptByPath().catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]) as Record<string, number> | null;
    if (!q || (!q[TICKET] && q['?'])) return null;
    return !!q[TICKET] && !(await helpRefs())?.every(saidNo); // one he said no to is on its way off this phone: it does not wait. Can't be read: it counts
  };
  let own = page.open();
  const first = own || (await kept());
  own ||= page.open(); // pressed while the phone was looking
  if (!own && !first) return first === null ? 'ask' : 'none';
  const end = Date.now() + ms;
  let tried = false;
  void page.again().catch(() => {}).then(() => { tried = true; });
  for (;;) {
    await new Promise((ok) => setTimeout(ok, 100));
    // what the page itself was told comes first: on a shared phone MCSA refuses the kept copy while the live one goes without his name (F41)
    if (own && !page.open()) return answer();
    if (tried && !own && (await kept()) === false) return !page.no() ? 'sent' : page.line().startsWith('refused') ? 'no' : 'none'; // refused as another man's: nothing of his was waiting
    if ((tried && page.line() !== 'sending') || Date.now() > end) return 'waits';
  }
}

/** What a log-out and a deletion share: look, try, and hold until he has read how it went */
export function helpFirst(tryHelp: () => Promise<Tried>) {
  let how = $state<'' | 'trying' | Exclude<Tried, 'none'>>(''), here = true;
  return {
    get how() { return how; },
    yes() { how = 'waits'; },
    /** he said stay, or left a deletion: nothing goes on without him */
    end() { here = false; },
    /** true: nothing of his waits, go on */
    async clear() {
      const look = setTimeout(() => { how = 'trying'; }, 300); // most men have nothing waiting: no flash
      const r = await tryHelp().catch((): Tried => 'ask');
      clearTimeout(look);
      how = r === 'none' ? '' : r;
      return here && r === 'none';
    }
  };
}
