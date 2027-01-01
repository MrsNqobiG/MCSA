import { listEntries } from './journal-store.js';
import { loadGoals } from './goals-store.js';
import { keptByPath } from './offline-queue.js';
import { onPhone, rows } from './message-store';
import { saidNo } from './said-no.js';
import { helpRefs } from './waiting-list';
export { default as Panel } from './LogOutPanel.svelte';

/** F42 (N38): what a log-out takes from this phone. Loaded when he asks to log out. null: this browser gave no answer. */
export type Goes = { journal: number; goals: number; unsent: number; asked: boolean } | null;
const GOING = new Set(['send', 'delete', 'receipts', 'block', 'mute', 'report', 'note', 'post']);
const soon = <T>(job: Promise<T>): Promise<T | null> => Promise.race([job.catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]);
export async function goes(who: string): Promise<Goes> {
  const [j, g, q, m, here, refs] = await Promise.all([soon(listEntries()), soon(loadGoals()), soon(keptByPath()), soon(rows()), soon(onPhone()), helpRefs()]);
  const his = (who || here?.who || '').toLowerCase(); // opened with no signal: the app knows somebody is signed in, not who
  if (!j || !g || !q || !m) return null;
  const waiting = m.filter(({ value: v }) => GOING.has(v.kind) && 'who' in v && v.who.toLowerCase() === his && !('no' in v && v.no)).length;
  const over = refs?.filter(saidNo).length ?? 0; // he said no to those: nothing of his waits to go there. Can't be read: they count
  return { asked: !!q['/api/crisis/tickets'] && (!refs || refs.length > over), journal: j.entries.length + j.unreadable, goals: g.goals.length + g.unreadable, unsent: waiting + Object.values(q).reduce((a, b) => a + b, 0) - over };
}
