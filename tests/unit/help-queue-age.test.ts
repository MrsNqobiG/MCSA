import { describe, it, expect, vi, afterEach } from 'vitest';
import { helpAgesOf, keptHelpAges } from '../../src/lib/offline-queue.js';
import { untilNextBucket } from '../../src/lib/help-queue-age.js';

/** O6: which things kept on the phone count as a help request that is stuck, and for how long. */
const TICKET = '/api/crisis/tickets';
describe('helpAgesOf (pure)', () => {
  const now = 1_000_000;
  it('skips an item with no message, another path, or no usable time; a missing body falls back to when it was kept', () => {
    expect(helpAgesOf([
      { id: 1, msg: undefined as never },
      { id: 2, msg: { path: '/api/checkin', queuedAt: now - 1000 } },
      { id: 3, msg: { path: TICKET, queuedAt: now - 4000 } },
      { id: 4, msg: { path: TICKET, body: { tappedAt: -5 } } },
      { id: 5, msg: { path: TICKET, body: {}, queuedAt: 0 } },
      { id: 6, msg: { path: TICKET, body: { tappedAt: 'x' as never } } },
      { id: 7, msg: { path: TICKET, body: { tappedAt: now - 2000, clientRef: 'his' } } }
    ] as Parameters<typeof helpAgesOf>[0], now)).toEqual([{ ref: '3', ageSeconds: 4 }, { ref: 'his', ageSeconds: 2 }]);
  });
});

describe('when the next age step comes', () => {
  it.each([[0, 300], [299, 1], [300, 1500], [1800, 5400], [86_399, 1], [86_400, Infinity], [Number.NaN, Infinity]])('%s s: in %s s', (age, left) => {
    expect(untilNextBucket(age)).toBe(left);
  });
});

describe('how long each request kept on this phone has waited (a stand-in store, real encryption)', () => {
  /** the smallest store that answers as IndexedDB does; only reads are possible */
  async function phone(o: { listed?: string[] | null; items?: { id: number; msg: unknown; broken?: boolean }[]; down?: boolean }) {
    const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const items = await Promise.all((o.items ?? []).map(async ({ id, msg, broken }) => {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      return { id, iv, ct: broken ? new Uint8Array(40) : new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(msg)))) };
    }));
    const seen = { opened: 0, closed: 0 };
    const answer = (result: unknown, error?: Error) => { const r: Record<string, unknown> = { result, error }; setTimeout(() => (r[error ? 'onerror' : 'onsuccess'] as () => void)?.(), 0); return r; };
    const db = { objectStoreNames: { contains: () => true }, close: () => { seen.closed++; },
      transaction: () => ({ objectStore: (n: string) => ({ get: () => answer(k), getAll: () => (o.down ? answer(null, new Error('down')) : answer(n === 'items' ? items : [k])) }) }) };
    vi.stubGlobal('indexedDB', { ...(o.listed === null ? {} : { databases: async () => (o.listed ?? ['other', 'mcsa-queue']).map((name) => ({ name })) }), open: () => { seen.opened++; return answer(db); } });
    return seen;
  }
  afterEach(() => vi.unstubAllGlobals());
  const ago = (s: number) => Date.now() - s * 1000;

  it('only help requests, each with its age; one that cannot be read is left out, and the store is closed again', async () => {
    for (const listed of [undefined, null]) {
      const seen = await phone({ listed, items: [{ id: 4, msg: { path: TICKET, body: { tappedAt: ago(600) } } }, { id: 5, msg: {}, broken: true }, { id: 6, msg: { path: '/api/checkin', queuedAt: ago(9) } }, { id: 7, msg: { path: TICKET, queuedAt: ago(60) } }] });
      expect(await keptHelpAges()).toEqual([{ ref: '4', ageSeconds: 600 }, { ref: '7', ageSeconds: 60 }]);
      expect(seen).toEqual({ opened: 1, closed: 1 });
    }
  });
  it('no store on this phone: nothing, and none is made', async () => {
    const seen = await phone({ listed: ['other'] });
    expect([await keptHelpAges(), seen]).toEqual([[], { opened: 0, closed: 0 }]);
  });
  it('the store fails: said, never "nothing is waiting", and it is closed', async () => {
    const seen = await phone({ down: true });
    await expect(keptHelpAges()).rejects.toThrow('down');
    expect(seen.closed).toBe(1);
  });
});
