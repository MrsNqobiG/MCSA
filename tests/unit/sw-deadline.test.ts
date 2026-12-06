import fs from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { deadline, timedFetch, keepWithin, settle, pool, fetchWhole, carryOver, planShellFetch, refreshCard, holdIfPossible, isHelpCard, safeMatch, freshFetch } from '../../src/lib/sw-deadline';

/**
 * L909q (crisis path): the worker's deadlines. One deadline covers headers, the BODY and storing (L909m's timer stopped at
 * the headers, so a stalled body held the install open); the timer race holds where AbortController is missing (the
 * operator's Chrome 55+ floor).
 */
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const okRes = (body: () => Promise<Blob>) => ({ ok: true, type: 'basic', status: 200, statusText: 'OK', headers: new Headers({ 'content-type': 'text/javascript' }), blob: body }) as unknown as Response;

describe('sw-deadline', () => {
  it('a body that never finishes is cut off at the deadline and nothing is stored', async () => {
    vi.useFakeTimers();
    const put = vi.fn();
    const f = vi.fn(async () => okRes(() => new Promise<Blob>(() => {}))) as unknown as typeof fetch; // headers at once, body never
    const p = keepWithin({ put }, '/_app/immutable/x.js', 20_000, f);
    const done = p.then(() => 'kept', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await done).toBe('timeout');
    expect(put).not.toHaveBeenCalled();
  });
  it('the deadline holds with no AbortController (Chrome 55-65, Firefox 52-56, Safari 11.1-12.0)', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('AbortController', undefined);
    const f = vi.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch; // headers never
    const done = timedFetch('/help', 8000, f).then(() => 'answered', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(8000);
    expect(await done).toBe('timeout');
    expect((f as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1]).toBeUndefined(); // no signal without AbortController
  });
  it('an ok answer is stored within the deadline; a 404, a 5xx or an opaque answer is not', async () => {
    const put = vi.fn(async () => undefined);
    const body = () => Promise.resolve(new Blob(['x']));
    await keepWithin({ put }, '/a.js', 1000, (async () => okRes(body)) as unknown as typeof fetch);
    expect(put).toHaveBeenCalledTimes(1);
    // L909v: what is stored, not only that something is — the key, the status, the headers and the bytes
    const [key, stored] = (put.mock.calls[0] as unknown) as [string, Response];
    expect(key).toBe('/a.js');
    expect(stored.status).toBe(200);
    expect(stored.headers.get('content-type')).toBe('text/javascript');
    expect(await stored.text()).toBe('x');
    for (const bad of [{ ok: false, type: 'basic', status: 404 }, { ok: false, type: 'basic', status: 503 }, { ok: true, type: 'opaque', status: 0 }]) {
      await expect(keepWithin({ put }, '/b.js', 1000, (async () => ({ ...bad, blob: body, headers: new Headers() })) as unknown as typeof fetch)).rejects.toThrow('not kept');
    }
    expect(put).toHaveBeenCalledTimes(1);
  });
  it('the work is aborted at the deadline where AbortController exists', async () => {
    vi.useFakeTimers();
    let seen: AbortSignal | undefined;
    const done = deadline((s) => { seen = s; return new Promise(() => {}); }, 500).catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(500);
    expect(await done).toBe('timeout');
    expect(seen?.aborted).toBe(true);
  });
  it('settle waits for every promise and never rejects (Promise.allSettled without the ES2020 API)', async () => {
    await expect(settle([Promise.reject(new Error('x')), Promise.resolve(1)])).resolves.toEqual([undefined, undefined]);
  });
});

describe('pool (L909r)', () => {
  it('never runs more than n at a time, runs every item, and ignores failures', async () => {
    let running = 0, peak = 0;
    const done: number[] = [];
    await pool([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4, async (i) => {
      running++; peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      if (i === 3) throw new Error('one fails');
      done.push(i);
    });
    expect(peak).toBe(4);
    expect(done.sort((a, b) => a - b)).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 10]);
  });
  it('L909t: with every request hanging, the whole shell step ends within its budget (not files/n x 20 s)', async () => {
    vi.useFakeTimers();
    const put = vi.fn();
    const hang = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
    const items = Array.from({ length: 130 }, (_, i) => `/_app/immutable/c${i}.js`);
    let started = 0;
    let settled = false;
    const p = pool(items, 4, (u) => { started++; return keepWithin({ put }, u, 20_000, hang); }, 90_000).then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(90_000 + 20_000); // the budget, plus the last started files' own deadline
    expect(settled, 'settled within budget + one deadline').toBe(true);
    await p;
    // L909y: exactly 5 rounds of 4 start (at 0, 20, 40, 60 and 80 s); none after the 90 s budget. Files not started are
    // kept on first use (L909n).
    expect(started).toBe(20);
  });
  it('an item\'s DEADLINE starts when it starts, not while it waits its turn (L909v: with keepWithin, queued items succeed)', async () => {
    vi.useFakeTimers();
    const put = vi.fn(async () => undefined);
    // each answer takes 15 s; with n=1 the 3rd item waits 30 s in the queue. A deadline from the CALL would kill it at 20 s;
    // a deadline from its own START (20 s > 15 s) lets every item through.
    const slow = (() => new Promise<Response>((r) => setTimeout(() => r(okRes(() => Promise.resolve(new Blob(['x'])))), 15_000))) as unknown as typeof fetch;
    const starts: number[] = [];
    const p = pool(['/a', '/b', '/c'], 1, (u) => { starts.push(Date.now()); return keepWithin({ put }, u, 20_000, slow); });
    await vi.advanceTimersByTimeAsync(3 * 15_000);
    await p;
    expect(put).toHaveBeenCalledTimes(3);
    // L909y: each started only when the previous ended (an uncapped pool would start all three at 0 and fail this)
    expect(starts.map((t) => t - starts[0])).toEqual([0, 15_000, 30_000]);
  });
});

describe('fetchWhole (L909u, the /help route)', () => {
  it('headers arrive but the body stalls: it gives up at the deadline (so the worker can answer with the numbers)', async () => {
    vi.useFakeTimers();
    const f = (async () => okRes(() => new Promise<Blob>(() => {}))) as unknown as typeof fetch;
    const done = fetchWhole('/help', 8000, f).then(() => 'answered', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(8000);
    expect(await done).toBe('timeout');
  });
  it('a whole answer keeps its status, headers and bytes', async () => {
    const f = (async () => okRes(() => Promise.resolve(new Blob(['<p>numbers</p>'])))) as unknown as typeof fetch;
    const res = await fetchWhole('/help', 8000, f);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/javascript');
    expect(await res.text()).toBe('<p>numbers</p>');
  });
});

describe('carryOver (L909w, an update on a slow link)', () => {
  it('copies the content-hashed chunks the old shell has, and returns only the ones still missing', async () => {
    const old = new Map([['/_app/immutable/a.1.js', new Response('A')], ['/_app/immutable/b.1.js', new Response('B')]]);
    const oldCache = { match: async (p: string) => old.get(p) };
    const stored = new Map<string, Response>();
    const into = { put: async (p: string, r: Response) => { stored.set(p, r); } };
    const missing = await carryOver(['/_app/immutable/a.1.js', '/_app/immutable/b.1.js', '/_app/immutable/c.2.js'], into, [oldCache]);
    expect(missing).toEqual(['/_app/immutable/c.2.js']);
    expect([...stored.keys()]).toEqual(['/_app/immutable/a.1.js', '/_app/immutable/b.1.js']);
    expect(await stored.get('/_app/immutable/a.1.js')!.text()).toBe('A');
  });
  it('no previous shell (a first install): everything is still missing', async () => {
    expect(await carryOver(['/x', '/y'], { put: async () => undefined }, [])).toEqual(['/x', '/y']);
  });
  it('L909aa: a put that throws (a full phone) does not reject; that file and the rest are fetched instead', async () => {
    const old = new Map([['/h1', new Response('1')], ['/h2', new Response('2')], ['/h3', new Response('3')]]);
    let n = 0;
    const into = { put: async () => { if (++n === 2) throw new DOMException('full', 'QuotaExceededError'); } };
    await expect(carryOver(['/h1', '/h2', '/h3'], into, [{ match: async (p: string) => old.get(p) }])).resolves.toEqual(['/h2']);
  });
  it('L909aa: a hit in the SECOND old cache is found; a cache whose match throws is treated as missing', async () => {
    const stored: string[] = [];
    const into = { put: async (p: string) => { stored.push(p); } };
    const first = { match: async () => undefined };
    const second = { match: async (p: string) => (p === '/a' ? new Response('A') : undefined) };
    expect(await carryOver(['/a', '/b'], into, [first, second])).toEqual(['/b']);
    expect(stored).toEqual(['/a']);
    const broken = { match: async () => { throw new Error('gone'); } };
    expect(await carryOver(['/c'], into, [broken])).toEqual(['/c']);
  });
});

describe('planShellFetch (L909aa)', () => {
  it('always fetches static files; fetches hashed files only when the carry-over missed them', () => {
    const shellAssets = ['/_app/immutable/a.js', '/_app/immutable/b.js', '/manifest.webmanifest', '/icon.png'];
    const build = ['/_app/immutable/a.js', '/_app/immutable/b.js'];
    expect(planShellFetch(shellAssets, build, new Set(['/_app/immutable/b.js']))).toEqual(['/_app/immutable/b.js', '/manifest.webmanifest', '/icon.png']);
    expect(planShellFetch(shellAssets, build, new Set(build))).toEqual(shellAssets); // nothing carried (first install, or no old cache)
    expect(planShellFetch(shellAssets, build, new Set())).toEqual(['/manifest.webmanifest', '/icon.png']); // everything hashed carried
  });
});

describe('refreshCard + holdIfPossible (L909ab/L909ad, the /help card)', () => {
  const ok = () => Promise.resolve(new Response('card', { status: 200 }));
  it('L909ad: the ANSWER never waits on storage — a store that never settles does not hold it', async () => {
    const r = refreshCard(ok, () => new Promise<void>(() => {}), () => {});
    const res = await r.answer;
    expect(await res!.text()).toBe('card');
  });
  it('`stored` settles only after the store (so a held promise covers the write), and the store gets a CLONE', async () => {
    const order: string[] = [];
    let release!: () => void;
    let storedBody = '';
    const store = (res: Response) => new Promise<void>((done) => { release = async () => { storedBody = await res.text(); order.push('stored'); done(); }; });
    const r = refreshCard(ok, store, () => {});
    const answer = await r.answer;
    const settled = r.stored.then(() => order.push('settled'));
    await new Promise((x) => setTimeout(x, 5));
    expect(order).toEqual([]);
    release();
    await settled;
    expect(order).toEqual(['stored', 'settled']);
    expect(storedBody).toBe('card');
    expect(await answer!.text()).toBe('card'); // the answer's body is still readable: the store had its own clone
  });
  it('a store that stalls is cut at its own deadline; `stored` still settles (never rejects)', async () => {
    vi.useFakeTimers();
    const r = refreshCard(ok, () => new Promise<void>(() => {}), () => {}, 20_000);
    let settled = false;
    r.stored.then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(settled).toBe(true);
  });
  it('a store that fails (a full phone) is swallowed; a network failure answers undefined, reported once; non-ok is not stored', async () => {
    const full = refreshCard(ok, () => Promise.reject(new DOMException('full', 'QuotaExceededError')), () => {});
    expect((await full.answer)?.status).toBe(200);
    await expect(full.stored).resolves.toBeUndefined();
    let told = 0;
    const down = refreshCard(() => Promise.reject(new Error('timeout')), async () => {}, () => { told++; });
    expect(await down.answer).toBeUndefined();
    await down.stored;
    expect(told).toBe(1);
    let n = 0;
    const bad = refreshCard(() => Promise.resolve(new Response('x', { status: 503 })), async () => { n++; }, () => {});
    await bad.stored;
    expect(n).toBe(0);
  });
  it('an engine whose waitUntil throws (e.g. Firefox 52, async extension) does not throw out of holdIfPossible', () => {
    const p = Promise.resolve();
    expect(() => holdIfPossible({ waitUntil: () => { throw new DOMException('too late', 'InvalidStateError'); } }, p)).not.toThrow();
    const held: unknown[] = [];
    holdIfPossible({ waitUntil: (q) => { held.push(q); } }, p);
    expect(held).toEqual([p]);
  });
  it('L909ad: carryOver under its deadline with an old cache that never answers ends at the deadline', async () => {
    vi.useFakeTimers();
    const never = { match: () => new Promise<Response | undefined>(() => {}) };
    const done = deadline(() => carryOver(['/a', '/b'], { put: async () => undefined }, [never]), 20_000).then(() => 'done', (e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await done).toBe('timeout');
  });
});

describe('L909ae: only the real card is kept, stored or shown; a cache error is a miss', () => {
  const TEL = ['tel:line-a', 'tel:line-b'];
  const html = (body: string, status = 200, type = 'text/html; charset=utf-8') => new Response(body, { status, headers: { 'content-type': type } });
  const card = '<a href="tel:line-a">A</a><a href="tel:line-b">B</a>';
  it('isHelpCard: the card passes; a maintenance page, a missing line, plain text or a 503 does not', async () => {
    expect(await isHelpCard(html(card), TEL)).toBe(true);
    expect(await isHelpCard(html('<h1>Down for maintenance</h1>'), TEL)).toBe(false);
    expect(await isHelpCard(html('<a href="tel:line-a">A</a>'), TEL)).toBe(false);
    expect(await isHelpCard(html(card, 200, 'text/plain'), TEL)).toBe(false);
    expect(await isHelpCard(html(card, 503), TEL)).toBe(false);
    expect(await isHelpCard(html(card), [])).toBe(false); // no lines to check is never a pass
  });
  it('refreshCard with the card check: a 200 that is not the card is neither answered with nor stored', async () => {
    let stored = 0;
    const r = refreshCard(() => Promise.resolve(html('<h1>maintenance</h1>')), async () => { stored++; }, () => {}, 20_000, (res) => isHelpCard(res, TEL));
    expect(await r.answer).toBeUndefined(); // → the worker answers with the numbers
    await r.stored;
    expect(stored).toBe(0); // → the kept card stays
    const good = refreshCard(() => Promise.resolve(html(card)), async () => { stored++; }, () => {}, 20_000, (res) => isHelpCard(res, TEL));
    expect(await (await good.answer)!.text()).toBe(card);
    await good.stored;
    expect(stored).toBe(1);
  });
  it('keepWithin with a content check refuses a 200 that is not the card (the install then fails loudly)', async () => {
    const put = vi.fn();
    const f = (async () => Object.assign(html('<h1>maintenance</h1>'), {})) as unknown as typeof fetch;
    const basic = (async () => { const r = html('<h1>maintenance</h1>'); Object.defineProperty(r, 'type', { value: 'basic' }); return r; }) as unknown as typeof fetch;
    await expect(keepWithin({ put }, '/help', 1000, basic, (res) => isHelpCard(res, TEL))).rejects.toThrow('not the expected content');
    expect(put).not.toHaveBeenCalled();
    void f;
  });
  it('safeMatch: a match that rejects or throws is a miss, never an error', async () => {
    expect(await safeMatch(() => Promise.reject(new Error('storage')))).toBeUndefined();
    expect(await safeMatch(() => { throw new Error('sync'); })).toBeUndefined();
    const r = new Response('x');
    expect(await safeMatch(() => Promise.resolve(r))).toBe(r);
  });
});

describe('L909af: the card is fetched past the HTTP cache, and a non-card 200 is reported', () => {
  it('freshFetch adds cache: no-cache and keeps the caller\'s own init (the abort signal)', async () => {
    const seen: unknown[] = [];
    vi.stubGlobal('fetch', (u: unknown, init: unknown) => { seen.push([u, init]); return Promise.resolve(new Response('x')); });
    const ctrl = new AbortController();
    await freshFetch('/help', { signal: ctrl.signal });
    expect(seen[0]).toEqual(['/help', { signal: ctrl.signal, cache: 'no-cache' }]);
  });
  it('refreshCard reports a 200 that is not the card (once), as well as a network failure', async () => {
    let told = 0;
    const r = refreshCard(() => Promise.resolve(new Response('<h1>maintenance</h1>', { headers: { 'content-type': 'text/html' } })), async () => {}, () => { told++; }, 20_000, async () => false);
    expect(await r.answer).toBeUndefined();
    expect(told).toBe(1);
  });
});
