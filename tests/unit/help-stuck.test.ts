import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/** O6: what the phone says about a help request it could not send: an age bucket and a device class, once per bucket. */
const kept = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/offline-queue.js', () => ({ keptHelpAges: kept }));
const g = globalThis as { fetch: typeof fetch };
let real: typeof fetch, sent: { path: string; o: RequestInit }[], answer: () => Promise<Response>;
const settle = () => new Promise((ok) => setTimeout(ok, 5));
const fresh = async () => { vi.resetModules(); return (await import('../../src/lib/help-stuck.js')).reportStuck; };
beforeEach(() => {
  real = g.fetch; sent = []; answer = async () => Response.json({ ok: true });
  g.fetch = ((path: string, o: RequestInit) => { sent.push({ path, o }); return answer(); }) as typeof fetch;
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
  vi.spyOn(Math, 'random').mockReturnValue(0); // the random wait has its own test
});
afterEach(() => { g.fetch = real; vi.unstubAllGlobals(); vi.restoreAllMocks(); kept.mockReset(); });

describe('a help request stuck on the phone is reported', () => {
  it('the whole of what is sent: the event, the bucket, the kind of phone', async () => {
    kept.mockResolvedValue([{ ref: 'r7', ageSeconds: 301 }]);
    await (await fresh())();
    expect(sent.map((s) => [s.path, s.o.method, s.o.keepalive, s.o.headers, JSON.parse(String(s.o.body))])).toEqual([
      ['/api/telemetry/net', 'POST', true, { 'content-type': 'application/json' }, { event: 'help_queue_stuck', deviceClass: 'android', ageBucket: '5m' }]
    ]);
  });
  it('a young one says nothing; each one speaks for itself; the same bucket is said once, the next bucket again', async () => {
    const report = await fresh();
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 299 }]); await report(); expect(sent).toHaveLength(0);
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 299 }, { ref: 'r2', ageSeconds: 400 }, { ref: 'r3', ageSeconds: 400 }]); await report(); await settle(); await report(); expect(sent).toHaveLength(2);
    kept.mockResolvedValue([{ ref: 'r2', ageSeconds: 1800 }]); await report(); expect(sent).toHaveLength(3);
  });
  it('his clock was put back, so the age is not known: just stuck at first, then counted here, and each step comes once', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh(), buckets = () => sent.map((s) => JSON.parse(String(s.o.body)).ageBucket);
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: null }]);
      await report(); expect(buckets()).toEqual(['5m']);
      await vi.advanceTimersByTimeAsync(1_499_000); expect(buckets()).toEqual(['5m']);
      await vi.advanceTimersByTimeAsync(3_000); expect(buckets()).toEqual(['5m', '30m']);
      await vi.advanceTimersByTimeAsync(86_400_000); expect(buckets()).toEqual(['5m', '30m', '2h', '1d']);
    } finally { vi.useRealTimers(); }
  });
  it('the clock is put back while it waits: the age never goes back, and a read that fails forgets nothing', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 1790 }]); await report(); expect(sent).toHaveLength(1);
      kept.mockRejectedValueOnce(new Error('storage')); await report();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 0 }]);
      await vi.advanceTimersByTimeAsync(11_000); await report();
      expect(sent.map((s) => JSON.parse(String(s.o.body)).ageBucket)).toEqual(['5m', '30m']);
    } finally { vi.useRealTimers(); }
  });
  it('two are kept while the clock is put back, and one of them goes: the other keeps its age; the first, seen again, starts anew', async () => {
    vi.useFakeTimers();
    try {
      await vi.advanceTimersByTimeAsync(5_000_000); // the page has been open for a while
      const report = await fresh(), told = () => sent.splice(0).map((s) => JSON.parse(String(s.o.body)).ageBucket);
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 1790 }, { ref: 'r2', ageSeconds: 1000 }]); await report(); expect(told()).toEqual(['5m', '5m']);
      await vi.advanceTimersByTimeAsync(5_000); kept.mockResolvedValue([{ ref: 'r1', ageSeconds: null }, { ref: 'r2', ageSeconds: null }]); await report(); expect(told()).toEqual([]);
      await vi.advanceTimersByTimeAsync(6_000); expect(told()).toEqual(['30m']);
      kept.mockResolvedValue([{ ref: 'r2', ageSeconds: null }]); await report(); kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 0 }, { ref: 'r2', ageSeconds: null }]); await report();
      await vi.advanceTimersByTimeAsync(790_000); expect(told(), 'r2 at half an hour; r1 at five minutes was said before').toEqual(['30m']);
    } finally { vi.useRealTimers(); }
  });
  it('a new request under an old number is a new one: known by its own reference', async () => {
    const report = await fresh();
    kept.mockResolvedValue([{ ref: 'first', ageSeconds: 400 }]); await report(); await settle();
    kept.mockResolvedValue([{ ref: 'second', ageSeconds: 400 }]); await report(); expect(sent).toHaveLength(2);
  });
  it.each([['no signal', async () => { throw new TypeError('x'); }], ['refused', async () => new Response('{}', { status: 503 })], ['dropped by the limit (one address can be many phones)', async () => Response.json({ ok: true, dropped: true })], ['a page from the network, not from us', async () => new Response('<p>Log in</p>')]])('%s: tried again at the next call', async (_w, bad) => {
    const report = await fresh();
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 400 }]);
    const good = answer; answer = bad; await report(); await settle();
    answer = good; await report(); await settle(); await report();
    expect(sent).toHaveLength(2);
  });
  it('no answer at all: given up after 12 seconds, and said again later', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 90_000 }]);
      const good = answer;
      answer = () => new Promise((_ok, no) => { sent.at(-1)!.o.signal!.addEventListener('abort', () => no(new Error('stopped'))); });
      await report(); await vi.advanceTimersByTimeAsync(11_999); await report(); expect(sent).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1); answer = good; await report(); expect(sent).toHaveLength(2);
    } finally { vi.useRealTimers(); }
  });
  it('the page stays open and nothing else happens: each age step is said when it comes, and one timer runs at a time', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh(), t0 = Date.now();
      kept.mockImplementation(async () => [{ ref: 'r1', ageSeconds: Math.round((Date.now() - t0) / 1000) }]);
      await report(); await report(); expect([sent.length, vi.getTimerCount()]).toEqual([0, 1]);
      await vi.advanceTimersByTimeAsync(302_000); expect(sent.map((s) => JSON.parse(String(s.o.body)).ageBucket)).toEqual(['5m']);
      await vi.advanceTimersByTimeAsync(86_400_000); expect(sent.map((s) => JSON.parse(String(s.o.body)).ageBucket)).toEqual(['5m', '30m', '2h', '1d']);
      expect(vi.getTimerCount()).toBe(0);
      kept.mockResolvedValue([]); await report(); expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it('two are kept: woken for the one whose step comes first, a second after it, and not before', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh(), t0 = Date.now(), since = (s: number) => s + Math.floor((Date.now() - t0) / 1000);
      kept.mockImplementation(async () => [{ ref: 'r1', ageSeconds: since(0) }, { ref: 'r2', ageSeconds: since(290) }]);
      await report(); await vi.advanceTimersByTimeAsync(10_999); expect(sent).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1); expect(sent).toHaveLength(1);
      kept.mockResolvedValue([]); await report(); expect(vi.getTimerCount(), 'an answered beacon leaves no clock running').toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it('a request that was only just kept says nothing yet, however old it is; its next step does', async () => {
    vi.useFakeTimers();
    try {
      vi.resetModules();
      const { watchKept } = await import('../../src/lib/help-stuck.js');
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 1795 }]);
      await watchKept(); await vi.advanceTimersByTimeAsync(5_000); expect(sent).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1_000); expect(sent).toHaveLength(1);
    } finally { vi.useRealTimers(); }
  });
  it('a queue that cannot be read: nothing said, nothing thrown', async () => {
    kept.mockRejectedValue(new Error('storage'));
    await expect((await fresh())()).resolves.toBeUndefined();
    expect(sent).toHaveLength(0);
  });
  it('the queue cannot be read at an age step: the later tries and the report still come, and a phone that never reads it again stops asking', async () => {
    vi.useFakeTimers();
    try {
      const report = await fresh(); kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 1795 }]); await (await import('../../src/lib/help-stuck.js')).watchKept();
      kept.mockRejectedValueOnce(new Error('storage')).mockResolvedValue([{ ref: 'r1', ageSeconds: 1801 }]);
      await vi.advanceTimersByTimeAsync(6_000); expect(sent).toHaveLength(0); await vi.advanceTimersByTimeAsync(30_000); expect(sent).toHaveLength(1);
      kept.mockReset().mockRejectedValue(new Error('storage')); await report(); expect(vi.getTimerCount(), 'the clock that is set stays').toBe(1); expect(kept).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(86_400_000); expect(kept).toHaveBeenCalledTimes(7); expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it('nothing was kept when it could last be read: a failed read starts nothing', async () => {
    vi.useFakeTimers();
    try { const report = await fresh(); kept.mockResolvedValue([]); await report(); kept.mockRejectedValue(new Error('storage')); await report(); expect(vi.getTimerCount()).toBe(0); } finally { vi.useRealTimers(); }
  });
  it('the limit we state is the true one: only the app\'s own page tries again', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'), users = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|ts|js)$/.test(f) && /from ['"][^'"]*help-stuck\.js/.test(readFileSync(`src/${f}`, 'utf8')));
    expect(users).toEqual(['lib/MockupApp.svelte']); expect(readFileSync('config/crisis-retry.v0.json', 'utf8')).toContain("while the app's own page is open");
  });
  it.each([['iPhone; CPU iPhone OS 17', 'ios'], ['Windows NT 10.0', 'desktop'], ['something', 'other']])('%s is %s', async (ua, cls) => {
    vi.stubGlobal('navigator', { userAgent: ua });
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 400 }]);
    await (await fresh())();
    expect(JSON.parse(String(sent[0].o.body)).deviceClass).toBe(cls);
  });
  it('each age step is reported up to a minute late, at random, so the time of the report is not the time he pressed', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(Math.random).mockReturnValue(0.5);
      const report = await fresh();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 299 }]); await report();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 400 }]);
      await vi.advanceTimersByTimeAsync(31_999); expect(sent).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1); expect(sent).toHaveLength(1);
    } finally { vi.useRealTimers(); }
  });
  it.each([['it goes', async () => { kept.mockResolvedValue([]); }, 0], ['it does not', async () => {}, 1], ['the try itself breaks', async () => { throw new Error('x'); }, 1]])('at an age step it is tried once more first: %s', async (_w, how, told) => {
    vi.useFakeTimers();
    try {
      vi.resetModules();
      const m = await import('../../src/lib/help-stuck.js'), send = vi.fn(how);
      m.sendWith(send);
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 299 }]); await m.watchKept(); expect(send).not.toHaveBeenCalled();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 301 }]); await vi.advanceTimersByTimeAsync(2_000);
      expect([send.mock.calls.length, sent.length]).toEqual([1, told]);
    } finally { vi.useRealTimers(); }
  });
  it('a try that never ends holds the report back for half a minute, no longer', async () => {
    vi.useFakeTimers();
    try {
      vi.resetModules();
      const m = await import('../../src/lib/help-stuck.js');
      m.sendWith(() => new Promise(() => {}));
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 299 }]); await m.watchKept();
      kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 90_000 }]);
      await vi.advanceTimersByTimeAsync(31_999); expect(sent).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1); expect(sent).toHaveLength(1);
    } finally { vi.useRealTimers(); }
  });
});

it('one he said "No, delete it" to, still on the phone because deleting failed: never reported, and no clock is set for it', async () => {
  const kv = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => { kv.set(k, v); }, removeItem: (k: string) => { kv.delete(k); } }); vi.useFakeTimers();
  try {
    const report = await fresh(), { noteNo } = await import('../../src/lib/said-no.js'); expect(noteNo('r1')).toBe(true);
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 400 }]); await report(); expect([sent.length, vi.getTimerCount()]).toEqual([0, 0]);
    kept.mockResolvedValue([{ ref: 'r1', ageSeconds: 400 }, { ref: 'r2', ageSeconds: 400 }]); await report(); expect(sent).toHaveLength(1);
  } finally { vi.useRealTimers(); }
});
