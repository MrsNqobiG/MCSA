import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/**
 * L827: "I'm not <handle>" (F82) and a log-out in another tab (F261) on the same request. The page never goes on saying "saved on
 * this phone" once the copy is gone, and it stays one request, marked. Synthetic; no database.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown, online = new Set<() => void>();
beforeAll(() => { had = g.window; g.window = { addEventListener: (_: string, f: () => void) => online.add(f), removeEventListener: (_: string, f: () => void) => online.delete(f) }; });
afterAll(() => { g.window = had; });
beforeEach(() => { online = new Set(); vi.useFakeTimers(); vi.stubGlobal('navigator', { onLine: false }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const sent = (line = 'sent') => new Response(JSON.stringify({ ok: true, line }), { status: 200, headers: { 'content-type': 'application/json' } });

/** `signal`: is there any; `hold`: the next copy waits before it is written */
function page() {
  const p = { signal: true, hold: null as Promise<void> | null, kept: [] as Record<string, unknown>[], bodies: [] as Record<string, unknown>[], states: [] as string[] };
  const r = createHelpRequester({
    enqueue: async (_p, b) => { if (p.hold) await p.hold; p.kept.push(b as Record<string, unknown>); },
    removeQueued: async (pred) => { p.kept = p.kept.filter((b) => !pred('/api/crisis/tickets', b)); },
    setState: (s) => { p.states.push(s); },
    fetchImpl: (async (_u: string, i: RequestInit) => { p.bodies.push(JSON.parse(String(i.body))); if (!p.signal) throw new Error('no signal'); return sent(p.bodies.at(-1)!.notHim ? 'sentNoReply' : 'sent'); }) as typeof fetch
  });
  return { p, r, says: () => p.states.at(-1), back: async () => { p.signal = true; for (const f of [...online]) f(); await vi.advanceTimersByTimeAsync(0); }, wiped: () => { p.kept = []; r.keptIsGone(); } };
}
const oneRequest = (bodies: Record<string, unknown>[]) => { expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies.at(-1)).toMatchObject({ notHim: true }); };

describe('"I\'m not <handle>" and a log-out in another tab', () => {
  it('it went as him, "not him" with no signal, then the log-out: the team has it and his name may be on it, he is told that, and it goes by itself when signal is back', async () => {
    const { p, r, says, back, wiped } = page();
    await r.start(); expect(says()).toBe('sent');
    p.signal = false; await r.notHim();
    expect(says()).toBe('nameStays'); expect(p.kept).toHaveLength(1); expect(p.kept[0]).toMatchObject({ notHim: true });
    wiped(); expect(says()).toBe('nameStays');
    await back(); expect(says()).toBe('sentNoReply'); oneRequest(p.bodies);
    const n = p.bodies.length; await vi.advanceTimersByTimeAsync(3_600_000); await back(); expect(p.bodies).toHaveLength(n); // answered: never again
  });
  it('the log-out first, then "not him" with no signal: nothing is kept on the cleared phone, he is told so, and the one request goes, marked, when signal is back', async () => {
    const { p, r, says, back, wiped } = page();
    await r.start(); wiped(); expect(says()).toBe('sent');
    p.signal = false; await r.notHim();
    expect(p.kept).toEqual([]); expect(p.states).not.toContain('queued'); expect(says()).toBe('nameStays');
    await back(); expect(says()).toBe('sentNoReply'); oneRequest(p.bodies); r.cancel();
  });
  it('the log-out lands while the copy is being swapped: never left on "saved", nothing left on the phone, and it goes when signal is back', async () => {
    for (const when of ['before the old copy is out', 'before the new one is in']) {
      const { p, r, says, back, wiped } = page();
      p.signal = false; await r.start(); expect(says()).toBe('queued');
      let go!: () => void; p.hold = new Promise<void>((ok) => { go = ok; });
      const off = r.notHim();
      if (when === 'before the new one is in') await vi.advanceTimersByTimeAsync(0);
      wiped(); p.hold = null; go(); await off;
      expect(says(), when).toBe('notSaved'); expect(p.kept, when).toEqual([]);
      await vi.advanceTimersByTimeAsync(3_600_000); expect(says(), when).toBe('notSaved');
      await back(); expect(says(), when).toBe('sentNoReply'); oneRequest(p.bodies); r.cancel();
    }
  });
});
