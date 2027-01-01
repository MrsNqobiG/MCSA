import { afterEach, beforeEach, expect, it, vi } from 'vitest';
/**
 * F276 — nothing waiting on the phone may be seen without the key it was sealed with: it would be taken for unreadable, and `flush` deletes that.
 * The browser's store is stood in for here, with the one rule that counts: a transaction that writes waits for every earlier one on the same tables.
 * `before` holds a transaction back until something else is done, so the bad moment is made on purpose, never waited for.
 */
type Req = { result?: unknown; error?: unknown; transaction?: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; addEventListener: (k: string, f: () => void) => void };
type Box = { rows: Map<unknown, unknown>; next: number; keyPath?: string };
let closed = 0;
let before: (names: string[], mode: string) => Promise<unknown> | undefined;

function browserStore() {
  const dbs = new Map<string, Map<string, Box>>(), running: { names: string[]; mode: string; over: Promise<void> }[] = [];
  const request = () => { const heard: [string, () => void][] = []; const r: Req = { addEventListener: (k, f) => void heard.push([k, f]) }; return { r, tell: (k: 'success' | 'error' | 'upgradeneeded') => { r[`on${k}` as 'onsuccess']?.(); for (const [n, f] of heard) if (n === k) f(); } }; };
  const connection = (boxes: Map<string, Box>) => ({
    version: 1, close() { closed++; }, objectStoreNames: Object.assign([...boxes.keys()], { contains: (n: string) => boxes.has(n) }),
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
        const writes = () => { if (mode !== 'readwrite') throw new Error('ReadOnlyError'); };
        const b = boxes.get(n)!, ask = (f: () => unknown) => { if (!open) throw new Error('TransactionInactiveError'); const { r, tell } = request(); asks.push(() => { try { r.result = f(); tell('success'); } catch (e) { r.error = e; tell('error'); } }); return r; };
        return {
          get: (k: unknown) => ask(() => b.rows.get(k)), getAll: () => ask(() => [...b.rows.values()]), count: () => ask(() => b.rows.size), delete: (k: unknown) => ask(() => { writes(); b.rows.delete(k); }), put: (v: unknown, k?: unknown) => ask(() => { writes(); b.rows.set(b.keyPath ? (v as Record<string, unknown>)[b.keyPath] : k, v); }),
          add: (v: object, k?: unknown) => ask(() => { writes(); if (b.keyPath) { const id = b.next++; b.rows.set(id, { ...v, [b.keyPath]: id }); return id; } if (b.rows.has(k)) throw new Error('ConstraintError'); b.rows.set(k, v); return k; })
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

/** L942: he reads once that his check-in's request is on the list, also over reloads; what is kept for later is the same check-in, and the note is never sent */
const CHECKIN = '/api/checkin', mood = { moodId: 'heavy', clientRef: 'made-up-2' };
const told = async (answer: 'kept' | 'sent' = 'kept') => { const seen: unknown[] = []; const r = await q.flush(async (p, b, _last, t) => { seen.push([p, b, t]); return answer; }, 'made_up_man'); return [r, ...seen]; };
it('a check-in our server could not store stays, and goes unchanged when it can be; he is told again until he has read it', async () => {
  await q.enqueue(CHECKIN, mood, 'made_up_man');
  const body = expect.objectContaining(mood);
  for (let i = 0; i < 2; i++) expect(await told()).toEqual([{ sent: 0, left: 1 }, [CHECKIN, body, false]]);
  await q.markTold(['another-one']); expect(await told()).toEqual([{ sent: 0, left: 1 }, [CHECKIN, body, false]]);
  await q.markTold([mood.clientRef]); expect(await told()).toEqual([{ sent: 0, left: 1 }, [CHECKIN, body, true]]);
  const [r, [, sent, was]] = await told('sent') as [unknown, [string, object, boolean]];
  expect([r, was, Object.keys(sent)]).toEqual([{ sent: 1, left: 0 }, true, expect.not.arrayContaining(['told'])]);
  expect(await told()).toEqual([{ sent: 0, left: 0 }]);
});
it('one he was told of is not told again, nor written again', async () => {
  await q.enqueue(CHECKIN, mood, 'made_up_man'); await q.markTold([mood.clientRef]); const seal = vi.spyOn(crypto.subtle, 'encrypt'); await q.markTold([mood.clientRef]); expect(seal).not.toHaveBeenCalled(); seal.mockRestore();
  expect(await told()).toEqual([{ sent: 0, left: 1 }, [CHECKIN, expect.objectContaining(mood), true]]);
});
it('the mark goes on a check-in only: never on a request for a person', async () => {
  await q.enqueue(HELP, { clientRef: mood.clientRef }, 'made_up_man'); await q.markTold([mood.clientRef]); expect(await told()).toEqual([{ sent: 0, left: 1 }, [HELP, expect.objectContaining({ clientRef: mood.clientRef }), false]]);
});
it('taken out by a log-out while the mark was being made: it is never put back', async () => {
  await q.enqueue(CHECKIN, mood, 'made_up_man'); const real = crypto.subtle.encrypt.bind(crypto.subtle);
  const seal = vi.spyOn(crypto.subtle, 'encrypt').mockImplementationOnce(async (...a) => { await q.removeWhere(() => true); return real(...a); });
  await q.markTold([mood.clientRef]); expect(seal).toHaveBeenCalled(); seal.mockRestore();
  expect(await q.keptByPath()).toEqual({});
});
it('one that could not be stored now does not hold back what is behind it, nor does a phone that can write nothing more; no answer at all does, and every first try says that more may follow', async () => {
  const other = { ...mood, clientRef: 'made-up-3' }, run = async (answers: string[]) => { const seen: [unknown, boolean][] = []; const r = await q.flush(async (_p, b, last) => { seen.push([(b as typeof mood).clientRef, last]); return answers.shift() as never; }, 'made_up_man'); return [r, seen]; };
  await q.enqueue(CHECKIN, mood, 'made_up_man'); await q.enqueue(CHECKIN, other, 'made_up_man');
  expect(await run(['retry'])).toEqual([{ sent: 0, left: 2 }, [['made-up-2', false]]]);
  const seal = vi.spyOn(crypto.subtle, 'encrypt').mockRejectedValue(new Error('QuotaExceededError'));
  expect(await run(['kept', 'kept'])).toEqual([{ sent: 0, left: 2 }, [['made-up-2', false], ['made-up-3', false]]]); await expect(q.markTold([mood.clientRef])).rejects.toThrow('Quota'); seal.mockRestore();
  expect(await run(['kept', 'sent'])).toEqual([{ sent: 1, left: 1 }, [['made-up-2', false], ['made-up-3', false]]]);
});
it('his request for a person waits for the yes behind it and is asked once more; not when the line drops on the way', async () => {
  await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, 'made_up_man'); await keep();
  const run = async (answers: string[]) => { const seen: [string, boolean][] = []; const r = await q.flush(async (p, _b, last) => { seen.push([p, last]); return (answers.shift() ?? 'too many') as never; }, 'made_up_man'); return [r, seen]; };
  expect(await run(['after_consent', 'retry'])).toEqual([{ sent: 0, left: 2 }, [[HELP, false], ['/api/consent', false]]]);
  expect(await run(['after_consent', 'sent', 'sent'])).toEqual([{ sent: 2, left: 0 }, [[HELP, false], ['/api/consent', false], [HELP, true]]]);
});
it('one that can not be read does not keep the next from being marked, nor does one with nothing in it; the queue is closed again', async () => {
  await q.enqueue(CHECKIN, undefined as never, 'made_up_man'); await q.enqueue(CHECKIN, { ...mood, clientRef: 'first' }, 'made_up_man'); await q.enqueue(CHECKIN, mood, 'made_up_man');
  const real = crypto.subtle.decrypt.bind(crypto.subtle); let n = 0; const broken = vi.spyOn(crypto.subtle, 'decrypt').mockImplementation(async (...a) => { if (++n === 2) throw new Error('unreadable'); return real(...a); });
  const seal = vi.spyOn(crypto.subtle, 'encrypt'); closed = 0; await q.markTold([mood.clientRef]); expect([n, seal.mock.calls.length, closed]).toEqual([3, 1, 1]); broken.mockRestore(); seal.mockRestore();
  closed = 0; await q.flush(async () => 'retry', 'made_up_man'); expect(closed).toBe(1);
});
it('L942 (POPIA s11(2)(b)): he takes his yes back while a round is under way: what was taken off the phone is not sent from the list that round had read, and the rest still goes', async () => {
  const CHECKIN = '/api/checkin', sent: string[] = [];
  await q.enqueue(HELP, { clientRef: 'made-up-h', consented: true }, 'made_up_man'); await q.enqueue(CHECKIN, { moodId: 'm3', clientRef: 'made-up-c' }, 'made_up_man'); await q.enqueue('/api/consent', { purpose: 'matching', granted: true, clientRef: 'made-up-k' }, 'made_up_man');
  await q.flush(async (p) => { sent.push(p); if (p === HELP) await q.removeWhere((path: string) => path === CHECKIN); return 'sent'; }, 'made_up_man');
  expect(sent[0]).toBe(HELP); expect(sent).toContain('/api/consent'); expect(sent).not.toContain(CHECKIN);
});
it('L942: a request for help is never held back by that look: it goes also when it was taken off the phone after the round began', async () => {
  const sent: unknown[] = []; for (const clientRef of ['made-up-1', 'made-up-2']) await q.enqueue(HELP, { clientRef, consented: true }, 'made_up_man');
  await q.flush(async (_p, b) => { sent.push((b as { clientRef: string }).clientRef); if (sent.length === 1) await q.removeWhere((path: string) => path === HELP); return 'sent'; }, 'made_up_man');
  expect(sent).toEqual(['made-up-1', 'made-up-2']);
});
