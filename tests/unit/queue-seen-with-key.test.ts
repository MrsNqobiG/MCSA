import { afterEach, beforeEach, expect, it, vi } from 'vitest';
/**
 * F276 — nothing waiting on the phone may be seen without the key it was sealed with: it would be taken for unreadable, and `flush` deletes that.
 * The browser's store is stood in for here, with the one rule that counts: a transaction that writes waits for every earlier one on the same tables.
 * `before` holds a transaction back until something else is done, so the bad moment is made on purpose, never waited for.
 */
type Req = { result?: unknown; error?: unknown; transaction?: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; addEventListener: (k: string, f: () => void) => void };
type Box = { rows: Map<unknown, unknown>; next: number; keyPath?: string };
let before: (names: string[], mode: string) => Promise<unknown> | undefined;

function browserStore() {
  const dbs = new Map<string, Map<string, Box>>(), running: { names: string[]; mode: string; over: Promise<void> }[] = [];
  const request = () => { const heard: [string, () => void][] = []; const r: Req = { addEventListener: (k, f) => void heard.push([k, f]) }; return { r, tell: (k: 'success' | 'error' | 'upgradeneeded') => { r[`on${k}` as 'onsuccess']?.(); for (const [n, f] of heard) if (n === k) f(); } }; };
  const connection = (boxes: Map<string, Box>) => ({
    version: 1, close() {}, objectStoreNames: Object.assign([...boxes.keys()], { contains: (n: string) => boxes.has(n) }),
    createObjectStore: (n: string, o?: { keyPath?: string }) => { const b: Box = { rows: new Map(), next: 1, keyPath: o?.keyPath }; boxes.set(n, b); },
    transaction(which: string | string[], mode = 'readonly') {
      const names = [which].flat(), asks: (() => void)[] = []; let open = true, end = () => {};
      const ahead = running.filter((t) => t.names.some((n) => names.includes(n)) && (mode !== 'readonly' || t.mode !== 'readonly')).map((t) => t.over);
      const me = { names, mode, over: new Promise<void>((ok) => { end = ok; }) }, held = before(names, mode);
      const go = async () => {
        await held; if (!held) await Promise.all(ahead);
        for (let quiet = 0; quiet < 3; ) { const next = asks.shift(); if (next) { quiet = 0; next(); } else quiet++; await new Promise((ok) => setImmediate(ok)); } // over once nothing more is asked of it
        open = false; running.splice(running.indexOf(me), 1); end();
      };
      if (!held) running.push(me);
      void go();
      return { objectStore: (n: string) => {
        const b = boxes.get(n)!, ask = (f: () => unknown) => { if (!open) throw new Error('TransactionInactiveError'); const { r, tell } = request(); asks.push(() => { try { r.result = f(); tell('success'); } catch (e) { r.error = e; tell('error'); } }); return r; };
        return {
          get: (k: unknown) => ask(() => b.rows.get(k)), getAll: () => ask(() => [...b.rows.values()]), count: () => ask(() => b.rows.size), delete: (k: unknown) => ask(() => void b.rows.delete(k)), put: (v: unknown, k: unknown) => ask(() => void b.rows.set(k, v)),
          add: (v: object, k?: unknown) => ask(() => { if (b.keyPath) { const id = b.next++; b.rows.set(id, { ...v, [b.keyPath]: id }); return id; } if (b.rows.has(k)) throw new Error('ConstraintError'); b.rows.set(k, v); return k; })
        };
      } };
    }
  });
  return {
    databases: async () => [...dbs.keys()].map((name) => ({ name, version: 1 })),
    open(name: string) {
      const { r, tell } = request();
      setImmediate(() => { const made = !dbs.has(name); if (made) dbs.set(name, new Map()); r.result = connection(dbs.get(name)!); if (made) { tell('upgradeneeded'); r.result = connection(dbs.get(name)!); } tell('success'); });
      return r;
    }
  };
}

let q: typeof import('../../src/lib/offline-queue.js');
beforeEach(async () => {
  vi.resetModules(); before = () => undefined;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }); vi.stubGlobal('indexedDB', browserStore());
  q = await import('../../src/lib/offline-queue.js'); await q.keptByPath(); await q.forgetSignedIn();
});
afterEach(() => vi.unstubAllGlobals());

const HELP = '/api/crisis/tickets', keep = () => q.enqueue(HELP, { clientRef: 'made-up' }, 'made_up_man');
/** he presses "I'm not safe" in another tab just before this page reads what is waiting */
const pressedMeanwhile = () => { let once = false; before = (names, mode) => { if (once || mode !== 'readonly' || !names.includes('items')) return; once = true; return keep(); }; };
/** an empty queue, no key in it */
const emptyQueue = () => q.flush(async () => 'retry', '');

it('the stand-in keeps a request, and it is sent once', async () => {
  await keep(); const sent: string[] = [];
  expect(await q.flush(async (p) => { sent.push(p); return 'sent'; }, 'made_up_man')).toEqual({ sent: 1, left: 0 }); expect(sent).toEqual([HELP]);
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
