import { listEntries } from './journal-store.js';
import { loadGoals } from './goals-store.js';
import { keptByPath } from './offline-queue.js';
import { onPhone, rows } from './message-store';
import { helpToGo } from './waiting-list';
export { default as Panel } from './LogOutPanel.svelte';

/** F42 (N38): what a log-out takes from this phone. Loaded when he asks to log out. null: this browser gave no answer. */
export type Goes = { journal: number; goals: number; unsent: number; asked: boolean } | null;
const GOING = new Set(['send', 'delete', 'receipts', 'block', 'mute', 'report', 'note', 'post']);
const soon = <T>(job: Promise<T>): Promise<T | null> => Promise.race([job.catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]);
export async function goes(who: string): Promise<Goes> {
  const [j, g, q, m, here, toGo] = await Promise.all([soon(listEntries()), soon(loadGoals()), soon(keptByPath()), soon(rows()), soon(onPhone()), helpToGo()]);
  const his = (who || here?.who || '').toLowerCase(); // opened with no signal: the app knows somebody is signed in, not who
  if (!j || !g || !q || !m) return null;
  const waiting = m.filter(({ value: v }) => GOING.has(v.kind) && 'who' in v && v.who.toLowerCase() === his && !('no' in v && v.no)).length;
  return { asked: !!q['/api/crisis/tickets'] && toGo, journal: j.entries.length + j.unreadable, goals: g.goals.length + g.unreadable, unsent: waiting + Object.values(q).reduce((a, b) => a + b, 0) };
}
