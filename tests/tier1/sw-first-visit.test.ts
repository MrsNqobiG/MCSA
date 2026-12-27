import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * G63 (operator, 24 Dec: "Fix it on my branch"): on a first visit offline help waited for every saved page's files (266, and
 * 46 seconds on a slow line). Now it waits for the card alone. The real worker runs here with a stand-in store and network.
 */
vi.mock('$app/manifest', () => ({ immutable: [{ path: '_app/home.js' }, { path: '_app/journal.js' }, { path: '_app/journal.css' }, { path: '_app/tools.js' }], assets: [{ path: 'theme-boot.js' }, { path: 'fonts/a.woff2' }] }));
vi.mock('$app/env', () => ({ version: 'test' }));
vi.mock('$app/paths', () => ({ asset: (p: string) => `/${p}` }));
vi.mock('virtual:saved-files', () => ({ default: ['_app/home.js', '_app/journal.js', '_app/journal.css', '_app/tools.js'], first: ['_app/home.js'], write: ['_app/tools.js'] }));

const ORIGIN = 'https://mcsa.test';
const PAGES = ['/access', '/tools', '/journal', '/goals'];
const REST = ['/_app/journal.js', '/_app/journal.css', '/_app/tools.js', '/fonts/a.woff2'];
let on: Record<string, (e: unknown) => void>;
let stores: Record<string, string[]>; // in the order they were kept
let said: Record<string, Response>; // what a kept file holds, for the worker's own note
let full: boolean; // the phone has no room left
let signal: boolean, broken: string | undefined, asked: string[], skipped: boolean, running: number, most: number;

async function worker(active: boolean) {
  vi.resetModules();
  on = {}; skipped = false;
  vi.stubGlobal('self', { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, navigator: { userAgent: 'x' }, clients: { claim: async () => {} }, skipWaiting: async () => { skipped = true; }, registration: { active: active ? {} : null } });
  await import('../../src/service-worker');
}
beforeEach(() => {
  vi.useFakeTimers();
  stores = {}; said = {}; full = false; signal = true; broken = undefined; asked = []; running = most = 0;
  const get = async (u: unknown) => {
    const p = typeof u === 'string' ? u : new URL((u as Request).url).pathname;
    asked.push(p); running++; most = Math.max(most, running);
    await new Promise((r) => setTimeout(r, 10));
    running--;
    if (!signal) throw new TypeError('no connection');
    return Object.defineProperty(new Response(p, { status: p === broken ? 502 : 200 }), 'type', { value: 'basic' }); // as from his own server: the worker keeps no other kind
  };
  const open = async (name: string) => {
    const s = (stores[name] ??= []);
    const put = async (key: unknown, r?: Response) => { const k = typeof key === 'string' ? key : (key as Request).url.slice(ORIGIN.length); if (full) throw new DOMException('no room', 'QuotaExceededError'); if (r) said[k] = r; if (!s.includes(k)) s.push(k); };
    const add = async (k: string) => { const r = await get(k); if (!r.ok) throw new TypeError('bad answer'); await put(k); };
    return { add, put, addAll: async (l: string[]) => { await Promise.all(l.map(get)); for (const k of l) await put(k); }, keys: async () => s.map((p) => ({ url: ORIGIN + p })), match: async (k: string) => said[k]?.clone() };
  };
  vi.stubGlobal('caches', { open, keys: async () => Object.keys(stores), delete: async (k: string) => delete stores[k], match: async (k: unknown) => Object.values(stores).flat().includes(typeof k === 'string' ? k : new URL((k as Request).url).pathname) ? new Response('kept') : undefined });
  vi.stubGlobal('location', { origin: ORIGIN });
  vi.stubGlobal('fetch', get);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const kept = () => (stores['mcsa-shell-test'] ?? []).filter((p) => p !== '/.mcsa-save-tries');
/** Runs one step of the worker's life; gives whether it ended well, and what was kept at that moment. */
async function step(name: 'install' | 'activate') {
  let end: 'ok' | 'failed' | undefined, at: string[] = [];
  on[name]({ waitUntil: (p: Promise<unknown>) => { void p.then(() => { end = 'ok'; at = [...kept()]; }, () => { end = 'failed'; }); } });
  for (let i = 0; i < 100 && !end; i++) await vi.advanceTimersByTimeAsync(5);
  return { end, at };
}
const aRequest = () => on.fetch({ request: { url: ORIGIN + '/api/health', method: 'GET', mode: 'cors' }, respondWith: () => {}, waitUntil: () => {} });

describe('his first visit', () => {
  it('offline help is on once the card is kept; nothing else was asked for', async () => {
    await worker(false);
    expect((await step('install')).end).toBe('ok');
    expect(skipped).toBe(true);
    expect(stores['mcsa-help-v1']).toEqual(['/help']);
    expect(asked).toEqual(['/help']);
  });
  it('taking over does not wait for the rest, and the rest follows: Home first, a few at a time, each page after its files', async () => {
    await worker(false); await step('install'); most = 0;
    const { end, at } = await step('activate');
    expect(end).toBe('ok');
    for (const f of REST) expect(at).not.toContain(f);
    await vi.advanceTimersByTimeAsync(500);
    for (const f of [...REST, ...PAGES]) expect(kept(), f).toContain(f);
    expect(most).toBeLessThanOrEqual(4);
    // L1125: the page for writing instead of calling is on the help path: straight after Home, and after its own file
    const when = (f: string) => kept().indexOf(f);
    expect(when('/')).toBeLessThan(when('/_app/tools.js')); expect(when('/_app/tools.js')).toBeLessThan(when('/help/write'));
    for (const f of [...REST.filter((x) => x !== '/_app/tools.js'), ...PAGES]) expect(when('/help/write'), f).toBeLessThan(when(f));
    expect(kept().slice(0, 3).sort()).toEqual(['/', '/_app/home.js', '/theme-boot.js']);
    expect(kept()[2]).toBe('/'); // Home counts as saved only with its files
    expect(new Set(asked).size, 'nothing is asked for twice').toBe(asked.length);
    expect(Math.min(...PAGES.map((p) => kept().indexOf(p)))).toBeGreaterThan(Math.max(...REST.map((f) => kept().indexOf(f))));
  });
  it('he opens Home before all its files are kept: that page is not kept until they are, so with no signal he gets the numbers, never half a page', async () => {
    await worker(false); await step('install');
    broken = '/_app/home.js';
    await step('activate'); await vi.advanceTimersByTimeAsync(500);
    const open = async () => {
      let got: Response | undefined;
      on.fetch({ request: { url: ORIGIN + '/?screen=home', method: 'GET', mode: 'navigate' }, respondWith: (p: Promise<Response>) => { void p.then((r) => { got = r; }); }, waitUntil: () => {} });
      await vi.advanceTimersByTimeAsync(7000);
      return got!;
    };
    expect((await open()).status).toBe(200);
    expect(kept().filter((p) => p.startsWith('/?') || p === '/')).toEqual([]);
    signal = false;
    const res = await open();
    expect(await res.text()).toBe('kept'); // the store's stand-in answer: the help card is the only page in it
    expect(Object.values(stores).flat().filter((p) => p === '/' || p.startsWith('/?') || p === '/help')).toEqual(['/help']);
  });
  it('a kept /?screen=x is not taken for Home, which opens with no signal', async () => {
    stores['mcsa-shell-test'] = ['/?screen=home'];
    await worker(true); aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(kept()).toContain('/');
  });
  it('the signal goes part-way: what came is kept, no page is called saved, and it carries on later without asking twice', async () => {
    await worker(false); await step('install');
    broken = '/_app/tools.js';
    await step('activate'); await vi.advanceTimersByTimeAsync(500);
    expect(kept()).toContain('/_app/journal.js');
    for (const p of PAGES) expect(kept()).not.toContain(p);
    asked = []; broken = undefined;
    aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(asked, 'not again at once while the signal is bad').toEqual([]);
    await vi.advanceTimersByTimeAsync(30_000);
    aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(asked).not.toContain('/_app/journal.js');
    for (const f of [...REST, ...PAGES]) expect(kept(), f).toContain(f);
  });
  it('the phone stops the worker part-way: the next request starts it again and it finishes', async () => {
    await worker(false); await step('install');
    void step('activate'); await vi.advanceTimersByTimeAsync(25);
    expect(kept()).toContain('/_app/home.js');
    const before = asked.length;
    await worker(true); // a new start of the same worker: its memory is gone
    aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(asked.slice(before)).not.toContain('/_app/home.js');
    for (const f of [...REST, ...PAGES]) expect(kept(), f).toContain(f);
    asked = []; aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(asked, 'finished: it never asks again').toEqual([]);
  });
});

describe('G78 (supervisor review of PR 74): a file or page that keeps failing', () => {
  const start = async () => { await worker(false); await step('install'); await step('activate'); await vi.advanceTimersByTimeAsync(500); };
  const home = async () => { on.fetch({ request: { url: ORIGIN + '/', method: 'GET', mode: 'navigate' }, respondWith: () => {}, waitUntil: () => {} }); await vi.advanceTimersByTimeAsync(500); };
  it('one page that fails stops no other page, and Home is still refreshed when he opens it', async () => {
    broken = '/tools';
    await start();
    for (const p of PAGES) expect(kept().includes(p), p).toBe(p !== '/tools');
    delete said['/'];
    await home();
    expect(said['/'], 'the copy of Home he just opened').toBeDefined();
  });
  it('the reviewer\'s case: /access answers 502, and every visit to /?screen=home is still kept', async () => {
    broken = '/access';
    await start();
    for (let i = 0; i < 5; i++) {
      delete said['/?screen=home'];
      on.fetch({ request: { url: ORIGIN + '/?screen=home', method: 'GET', mode: 'navigate' }, respondWith: () => {}, waitUntil: () => {} });
      await vi.advanceTimersByTimeAsync(500);
      expect(said['/?screen=home'], `visit ${i + 1}`).toBeDefined();
    }
  });
  it('each try that keeps nothing new makes the next wait twice as long, also when the phone stops the worker in between', async () => {
    broken = '/tools';
    await start();
    const tries: number[] = [];
    for (let s = 0; s < 900; s += 10) {
      await worker(true); // stopped and started again: its memory is gone
      asked = []; aRequest(); await vi.advanceTimersByTimeAsync(10_000);
      if (asked.includes('/tools')) tries.push(s);
    }
    const gaps = tries.slice(1).map((t, i) => t - tries[i]);
    expect(tries.length).toBeLessThanOrEqual(6); // in 15 minutes
    expect(gaps).toEqual([...gaps].sort((a, b) => a - b));
    expect(gaps.at(-1)!).toBeGreaterThanOrEqual(200);
    broken = undefined; await vi.advanceTimersByTimeAsync(6 * 3_600_000);
    aRequest(); await vi.advanceTimersByTimeAsync(500);
    expect(kept()).toContain('/tools');
  });
  it('a full phone: nothing is downloaded, however often he opens the app', async () => {
    await worker(false); await step('install');
    full = true; asked = [];
    for (let i = 0; i < 5; i++) { await worker(true); aRequest(); await vi.advanceTimersByTimeAsync(60_000); }
    expect(asked).toEqual([]);
  });
});

describe('an update, on a phone that already has the app', () => {
  it('waits for every file and page before it takes over: clearing the old copies must never cost him his journal page', async () => {
    stores['mcsa-shell-old'] = ['/journal'];
    await worker(true);
    const { end, at } = await step('install');
    expect(end).toBe('ok');
    for (const f of ['/_app/home.js', ...REST, ...PAGES]) expect(at, f).toContain(f);
  });
  it('no signal during the update: it does not take over, and the old copies stay', async () => {
    stores['mcsa-shell-old'] = ['/journal'];
    await worker(true); signal = false;
    expect((await step('install')).end).toBe('failed');
    expect(skipped).toBe(false);
    expect(stores['mcsa-shell-old']).toEqual(['/journal']);
  });
});
