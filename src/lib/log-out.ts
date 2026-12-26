import { listEntries } from './journal-store.js';
import { loadGoals } from './goals-store.js';
import { keptByPath } from './offline-queue.js';
import retryCfg from '../../config/crisis-retry.v0.json';
import { onPhone, rows } from './message-store';
export { default as Panel } from './LogOutPanel.svelte';

/** F42 (N38): what a log-out takes from this phone. Loaded when he asks to log out. null: this browser gave no answer. */
export type Goes = { journal: number; goals: number; unsent: number; asked: boolean } | null;
const GOING = new Set(['send', 'delete', 'receipts', 'block', 'mute', 'report', 'note', 'post']);
const soon = <T>(job: Promise<T>): Promise<T | null> => Promise.race([job.catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]);
/**
 * F270 (operator, 29 Nov to 1 Dec: "Let it complete", "One more try first", "wait and date them"): a request for a person that has not gone
 * gets one more try before a log-out, and the try has an end. `live`: what the page itself says of it; `again`: send what waits now, the kept
 * one too; `no`: did MCSA refuse one. 'none': nothing was waiting. 'sent' only on MCSA's own yes ('alone': without his name, so nobody can
 * write back). 'ask': this phone cannot say what is kept on it, so he is asked (30 Nov, "Ask him").
 */
export type Tried = 'none' | 'sent' | 'alone' | 'no' | 'waits' | 'ask';
export async function oneMoreTry(live: () => string, again: () => Promise<unknown>, no: () => boolean, ms = retryCfg.attemptTimeoutMs + 1000): Promise<Tried> {
  const open = () => ['sending', 'queued', 'notSaved'].includes(live());
  const kept = async () => { const q = await soon(keptByPath()); return !q || (!q['/api/crisis/tickets'] && q['?']) ? null : !!q['/api/crisis/tickets']; };
  let own = open();
  const first = own || (await kept());
  own ||= open(); // pressed while the phone was looking
  if (!own && !first) return first === null ? 'ask' : 'none';
  const end = Date.now() + ms;
  void again().catch(() => {});
  do {
    await new Promise((ok) => setTimeout(ok, 250));
    if (open() || (await kept()) !== false || open()) continue;
    // what the page itself was told comes first: on a shared phone MCSA refuses the kept copy while the live one goes without his name (F41)
    if (own && live().startsWith('sent')) return ['sentNoName', 'sentNoReply'].includes(live()) ? 'alone' : 'sent';
    return own || no() ? 'no' : 'sent';
  } while (Date.now() < end);
  return 'waits';
}
export async function goes(who: string): Promise<Goes> {
  const [j, g, q, m, here] = await Promise.all([soon(listEntries()), soon(loadGoals()), soon(keptByPath()), soon(rows()), soon(onPhone())]);
  const his = (who || here?.who || '').toLowerCase(); // opened with no signal: the app knows somebody is signed in, not who
  if (!j || !g || !q || !m) return null;
  const waiting = m.filter(({ value: v }) => GOING.has(v.kind) && 'who' in v && v.who.toLowerCase() === his && !('no' in v && v.no)).length;
  return { asked: !!q['/api/crisis/tickets'], journal: j.entries.length + j.unreadable, goals: g.goals.length + g.unreadable, unsent: waiting + Object.entries(q).reduce((a, [k, b]) => a + (k === 'went' ? 0 : b), 0) };
}
