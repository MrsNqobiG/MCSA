import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { browserStore, hold } from '../helpers/browser-store';
/**
 * F276 — nothing waiting on the phone may be seen without the key it was sealed with: it would be taken for unreadable, and `flush` deletes that.
 * The browser's store is stood in for here, with the one rule that counts: a transaction that writes waits for every earlier one on the same tables.
 * `before` holds a transaction back until something else is done, so the bad moment is made on purpose, never waited for.
 */
let q: typeof import('../../src/lib/offline-queue.js');
beforeEach(async () => {
  vi.resetModules(); hold.before = () => undefined;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }); vi.stubGlobal('indexedDB', browserStore());
  q = await import('../../src/lib/offline-queue.js'); await q.keptByPath(); await q.forgetSignedIn();
});
afterEach(() => vi.unstubAllGlobals());

const HELP = '/api/crisis/tickets', keep = () => q.enqueue(HELP, { clientRef: 'made-up' }, 'made_up_man');
/** he presses "I'm not safe" in another tab just before this page reads what is waiting */
const pressedMeanwhile = () => { let once = false; hold.before = (names, mode) => { if (once || mode !== 'readonly' || !names.includes('items')) return; once = true; return keep(); }; };
/** an empty queue, no key in it */
const emptyQueue = () => q.flush(async () => 'retry', '');

it('the stand-in keeps a request, and it is sent once', async () => {
  await keep(); const sent: string[] = [];
  expect(await q.flush(async (p) => { sent.push(p); return 'sent'; }, 'made_up_man')).toEqual({ sent: 1, asked: 0, left: 0 }); expect(sent).toEqual([HELP]);
});
it('a request for a person kept while the queue is being sent is still there, and is sent', async () => {
  await emptyQueue(); pressedMeanwhile(); const sent: string[] = [], send = async (p: string) => { sent.push(p); return 'sent' as const; };
  await q.flush(send, 'made_up_man'); await q.flush(send, 'made_up_man'); expect(sent).toEqual([HELP]);
});
it('counting what waits meanwhile never calls it unreadable', async () => { await emptyQueue(); pressedMeanwhile(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 }); });
it('taking out what has been dealt with sees it, and takes it out', async () => {
  await emptyQueue(); pressedMeanwhile(); const seen: string[] = []; await q.removeWhere((p) => { seen.push(p); return true; });
  expect(seen).toEqual([HELP]); expect(await q.keptByPath()).toEqual({});
});
