/**
 * F319 (operator, 27 Dec 2026: "Only with signal"): his journal, goals, plans, courses, tools log and check-in week are hidden once MCSA has
 * really answered that nobody is signed in. A failed, slow or cut-off question never hides anything, so with no signal they open as before.
 * It hides, it doesn't lock: nothing is deleted, and everything is there again when he signs in. Messages and Home see to themselves
 * (message-store.ts, TodayCard.svelte). Help is not one of these pages and never waits for this.
 */
import SignInToSee from './SignInToSee.svelte';
import { cookieMan, startAgain, tagOf, whose } from './private-wipe.js';

/** whose private pages this phone would show now; '' when nobody has signed in since the last log-out: what is written signed out stays open */
const his = () => cookieMan() ?? whose().men[whose().now] ?? '';

/** @param set called with what stands in the page's place when it must be hidden, null when it may be seen again */
export function watch(set: (instead: typeof SignInToSee | null) => void): () => void {
  let over = false, asking = false, last = -Infinity, hiddenFor = '';
  async function ask() {
    const man = his();
    if (asking || !man || performance.now() - last < 2000) return;
    asking = true; last = performance.now();
    try {
      const r = await fetch('/api/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      const me = r.ok ? ((await r.json()) as { signedIn?: unknown; handle?: unknown }) : null;
      if (over) return;
      if (me?.signedIn === false) { if (his() === man) { hiddenFor = man; set(SignInToSee); } }
      else if (me?.signedIn === true && hiddenFor) { // back: he, with what he was typing still in the page; or another man, who never sees it
        if (typeof me.handle === 'string' && (await tagOf(me.handle)) === hiddenFor) { hiddenFor = ''; if (!over) set(null); } else startAgain();
      }
    } catch { /* no answer, or not MCSA's: nothing is hidden for that */ }
    finally { asking = false; }
  }
  const back = () => { if (document.visibilityState === 'visible') void ask(); };
  const shown = (e: PageTransitionEvent) => { if (e.persisted) void ask(); };
  void ask();
  document.addEventListener('visibilitychange', back); addEventListener('online', back); addEventListener('focus', back); addEventListener('pageshow', shown);
  return () => { over = true; document.removeEventListener('visibilitychange', back); removeEventListener('online', back); removeEventListener('focus', back); removeEventListener('pageshow', shown); };
}
