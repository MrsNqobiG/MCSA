import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

/**
 * F65: the phone's store of kept files can fail to answer at all, neither with a file nor with "not here". The worker then
 * waited for ever, so /help stayed blank with the connection working. The real worker runs here with a store and a network
 * that each answer, find nothing, fail, or never answer; the clock is false, so "never" is really never.
 */
vi.mock('$app/manifest', () => ({ immutable: [{ path: '_app/start.js' }, { path: '_app/page.css' }], assets: [{ path: 'theme-boot.js' }] }));
vi.mock('$app/env', () => ({ version: 'test' }));
// the worker keeps only the scripts and styles on the saved-pages list (operator, 23 Dec); these two stand for files on it
vi.mock('virtual:saved-files', () => ({ default: ['_app/start.js', '_app/page.css'] }));
vi.mock('$app/paths', () => ({ asset: (p: string) => `/${p}` }));

const ORIGIN = 'https://mcsa.test';
const never = <T>() => new Promise<T>(() => {});
type Store = 'has it' | 'empty' | 'never' | 'late';
type Net = 'answers' | 'fails' | 'never' | 'error page';
let on: Record<string, (e: unknown) => void>;
let store: Store, net: Net, lateMs: number, dropped: number, sent: { to: string; o?: RequestInit }[], held: Promise<unknown>[], puts: string[];

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  on = {}; store = 'has it'; net = 'answers'; lateMs = 2500; dropped = 0; sent = []; held = []; puts = [];
  const copy = (k: unknown) => new Response(`kept ${typeof k === 'string' ? k : new URL((k as Request).url).pathname}`);
  const match = (k: unknown) => store === 'never' ? never() : store === 'late' ? new Promise((r) => setTimeout(() => r(copy(k)), lateMs)) : Promise.resolve(store === 'has it' ? copy(k) : undefined);
  const slow = <T>(v: T) => (store === 'never' ? never<T>() : Promise.resolve(v));
  vi.stubGlobal('caches', { match, open: () => slow({ match, put: async (_k: unknown, r: Response) => { puts.push(await r.text()); return slow(undefined); }, add: () => slow(undefined), addAll: () => slow(undefined) }), keys: () => slow(['mcsa-shell-old']), delete: () => slow(true) });
  vi.stubGlobal('location', { origin: ORIGIN });
  vi.stubGlobal('self', { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, navigator: { userAgent: 'x' }, clients: { claim: vi.fn(async () => {}) }, skipWaiting: async () => {}, registration: {} });
  vi.stubGlobal('fetch', (_: unknown, o?: RequestInit & { signal?: AbortSignal }) => sent.push({ to: typeof _ === 'string' ? _ : (_ as Request).url, o }) && net === 'answers' ? Promise.resolve(new Response('from the network'))
    : net === 'error page' ? Promise.resolve(new Response('bad gateway', { status: 502 }))
    : net === 'fails' ? Promise.reject(new TypeError('no connection'))
    : new Promise((__, no) => o?.signal?.addEventListener('abort', () => { dropped++; no(new DOMException('late', 'AbortError')); })));
  await import('../../src/service-worker');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What the page is given, and after how many seconds; null when nothing came within a minute. */
async function ask(path: string, mode = 'no-cors') {
  let answer: Promise<Response> | undefined;
  const request = { url: ORIGIN + path, method: 'GET', mode } as Request;
  on.fetch({ request, respondWith: (p: Promise<Response>) => { answer = p; }, waitUntil: (p: Promise<unknown>) => { held.push(p); } });
  let got: Response | undefined;
  void answer!.then((r) => { got = r; });
  for (let s = 0; s <= 60; s += 0.5) {
    await vi.advanceTimersByTimeAsync(s === 0 ? 0 : 500);
    if (got) return { after: s, failed: got.type === 'error', text: got.type === 'error' ? '' : await got.text() };
  }
  return null;
}
const beacons = () => sent.filter((s) => s.to === '/api/telemetry/net').map((s) => (JSON.parse(String(s.o!.body)) as { event: string }).event);
const raw = async (path: string) => { let answer!: Promise<Response>; on.fetch({ request: { url: ORIGIN + path, method: 'GET', mode: 'navigate' } as Request, respondWith: (p: Promise<Response>) => { answer = p; }, waitUntil: (p: Promise<unknown>) => { held.push(p); } }); await vi.advanceTimersByTimeAsync(9000); return answer; };

describe('the help card: checked with our server, stored whole, reported only when it was missing', () => {
  it('our server is asked past the browser\'s copy, another page is never followed to, and the worker lives until the card is stored', async () => {
    expect((await raw('/help')).headers.get('cache-control')).toBe('no-store');
    expect(sent.find((s) => s.to === '/help')?.o).toMatchObject({ cache: 'no-cache', redirect: 'error' });
    expect(held).toHaveLength(1);
    await held[0];
    expect(puts).toEqual(['from the network']);
  });
  it('it stands in for another page that cannot load: the browser may not keep it under that address either', async () => {
    net = 'fails'; store = 'empty';
    const on1 = await raw('/directory');
    expect([on1.status, on1.headers.get('cache-control')]).toEqual([503, 'no-store']); // the worker's own numbers
    const only = (k: unknown) => Promise.resolve(k === '/help' ? new Response('kept card', { headers: { 'cache-control': 'public, max-age=86400' } }) : undefined);
    vi.stubGlobal('caches', { match: only, open: async () => ({ match: only, put: async () => {} }) });
    const on2 = await raw('/directory');
    expect([await on2.text(), on2.headers.get('cache-control')]).toEqual(['kept card', 'no-store']);
  });
  it('a kept card that could not be checked is one thing (he has the numbers); no card at all is another; each is said once', async () => {
    await raw('/help'); await Promise.all(held); expect(beacons(), 'checked').toEqual([]);
    for (net of ['fails', 'error page'] as Net[]) { sent = []; held = []; await raw('/help'); await Promise.all(held); expect(beacons(), net).toEqual(['help_refresh_failed']); }
    for (net of ['fails', 'error page'] as Net[]) { sent = []; store = 'empty'; held = []; await raw('/help'); await Promise.all(held); expect(beacons(), net).toEqual(['help_fetch_failed']); }
    expect(puts, 'an error page is never stored').toEqual(['from the network']);
  });
  it('the browser cannot even ask (fetch throws, headers cannot be copied): the kept card, as it is', async () => {
    vi.stubGlobal('fetch', () => { throw new Error('no'); });
    vi.stubGlobal('Headers', class { constructor() { throw new Error('no'); } });
    expect(await (await raw('/help')).text()).toBe('kept /help');
  });
});
describe('a check that never answers', () => {
  const open = () => on.fetch({ request: { url: ORIGIN + '/help', method: 'GET', mode: 'navigate' }, respondWith: () => {}, waitUntil: (p: Promise<unknown>) => { held.push(p); } });
  it('is given up after half a minute, and the worker is not held open by it', async () => {
    net = 'never'; open(); let ended = false; void held[0].then(() => { ended = true; });
    await vi.advanceTimersByTimeAsync(29_999); expect([dropped, ended]).toEqual([0, false]);
    await vi.advanceTimersByTimeAsync(1); expect([dropped, ended]).toEqual([1, true]);
  });
  it('a store that never takes the new card holds the worker for a minute at most', async () => {
    vi.stubGlobal('caches', { match: async () => new Response('kept'), open: async () => ({ put: () => never() }) });
    open(); let ended = false; void held[0].then(() => { ended = true; });
    await vi.advanceTimersByTimeAsync(59_999); expect(ended).toBe(false);
    await vi.advanceTimersByTimeAsync(1); expect(ended).toBe(true);
  });
});
describe('our own "busy, try again" page', () => {
  const answer = (headers: Record<string, string>) => vi.stubGlobal('fetch', async () => new Response('busy page', { status: 503, headers }));
  it('his kept page first; then the busy page itself, not the help card', async () => {
    answer({ 'x-mcsa-busy': '1' });
    expect(await (await raw('/grootman')).text()).toBe('kept /grootman');
    store = 'empty';
    const r = await raw('/grootman'); expect([r.status, await r.text()]).toEqual([503, 'busy page']);
  });
  it("a proxy's error page is never shown: the card, or the numbers", async () => {
    answer({}); store = 'empty';
    expect(await (await raw('/grootman')).text()).not.toBe('busy page');
  });
  it('a staff page keeps its own words', async () => {
    answer({ 'x-mcsa-busy': '1' });
    expect(await (await raw('/expert')).text()).toContain('Server not answering');
  });
});
describe('a new release on his phone', () => {
  /** runs the step; what was kept, in order, and whether the new worker took over */
  const step = async (name: 'install' | 'activate', failing: string[] = [], hangs = false) => {
    const did: string[] = [], name0 = (k: unknown) => typeof k === 'string' ? k : new URL((k as Request).url, ORIGIN).pathname;
    const add = async (cache: string, k: unknown) => { const n = name0(k); did.push(`${cache.replace(/-[^-]*$/, '')} ${n}`); if (typeof k !== 'string') req = k as Request; if (failing.includes(n)) throw new Error('no'); };
    let req: Request | undefined, end: Promise<unknown> | undefined;
    vi.stubGlobal('Request', class { constructor(public url: string, public o: RequestInit) { this.url = ORIGIN + url; } });
    vi.stubGlobal('caches', { open: async (c: string) => ({ add: (k: unknown) => add(c, k), addAll: async (l: unknown[]) => { for (const k of l) await add(c, k); } }),
      keys: async () => names, delete: (k: string) => { did.push(`gone ${k}`); return hangs ? never() : Promise.resolve(true); } });
    (self as unknown as { skipWaiting: () => Promise<void> }).skipWaiting = async () => { did.push('ready'); };
    on[name]({ waitUntil: (p: Promise<unknown>) => { end = p; } });
    const result = end!.then(() => 'done', () => 'failed');
    await vi.advanceTimersByTimeAsync(4000);
    return { did, req: (req as unknown as { o: RequestInit })?.o, result: await Promise.race([result, Promise.resolve().then(() => 'still going')]) };
  };
  let names: string[] = [];
  it('the card first, fresh from our server and never another page; then the app; a page that fails stops nothing', async () => {
    const { did, req, result } = await step('install', ['/', '/tools']);
    expect([did[0].endsWith(' /help'), req, did.at(-1), result]).toEqual([true, { cache: 'reload', redirect: 'error', signal: expect.any(AbortSignal) }, 'ready', 'done']);
    for (const p of ['/_app/start.js', '/tools', '/journal', '/settings/contact']) expect(did.some((d) => d.endsWith(` ${p}`)), p).toBe(true);
    expect(beacons()).toEqual([]);
  });
  it('no card: the release is refused, the old one stays, and we hear of it', async () => {
    const { did, result } = await step('install', ['/help']);
    expect([did.length, result, beacons()]).toEqual([1, 'failed', ['sw_install_failed']]);
  });
  it('an older phone has no AbortSignal.timeout: the card is kept all the same', async () => {
    const real = AbortSignal.timeout;
    try { (AbortSignal as { timeout?: unknown }).timeout = undefined; const { did, result } = await step('install'); expect([did[0].endsWith(' /help'), did.at(-1), result]).toEqual([true, 'ready', 'done']); }
    finally { AbortSignal.timeout = real; }
  });
  it('the line is dead: after a minute the card is given up, and we hear of it; an answer in time leaves no clock running', async () => {
    let asked: Request | undefined, end: Promise<unknown> | undefined, card = () => never<void>();
    vi.stubGlobal('caches', { open: async () => ({ add: (k: unknown) => { if (typeof k === 'string') return Promise.resolve(); asked = k as Request; return Promise.race([card(), new Promise((_, no) => { asked!.signal.addEventListener('abort', () => no(new Error('late'))); })]); }, addAll: async () => {} }), keys: async () => [], delete: async () => true });
    vi.stubGlobal('Request', class { signal: AbortSignal; constructor(public url: string, o: RequestInit) { this.signal = o.signal!; } });
    const install = () => { on.install({ waitUntil: (p: Promise<unknown>) => { end = p.then(() => 'done', () => 'failed'); } }); };
    install(); await vi.advanceTimersByTimeAsync(59_999); expect([asked!.signal.aborted, beacons()]).toEqual([false, []]);
    await vi.advanceTimersByTimeAsync(1); expect([await end, beacons()]).toEqual(['failed', ['sw_install_failed']]);
    card = async () => {}; install(); await vi.advanceTimersByTimeAsync(5000); expect(await end).toBe('done'); await vi.advanceTimersByTimeAsync(120_000); expect(asked!.signal.aborted).toBe(false);
  });
  it('clears out old copies only: today\'s card, app and pictures stay; a store that hangs holds no page up', async () => {
    names = ['mcsa-old-shell', 'something else'];
    expect((await step('activate')).did).toEqual(['gone mcsa-old-shell', 'gone something else']);
    expect((self as unknown as { clients: { claim: unknown } }).clients.claim).toHaveBeenCalledOnce();
    const kept: string[] = [];
    vi.stubGlobal('caches', { match: async () => undefined, open: async (c: string) => { kept.push(c); return { match: async () => undefined, put: async () => {}, add: async () => {}, addAll: async () => {} }; } });
    let end: Promise<unknown> | undefined; on.install({ waitUntil: (p: Promise<unknown>) => { end = p; } }); await end;
    await raw('/look/a.avif');
    names = [...new Set(kept)];
    expect(names).toHaveLength(3);
    expect((await step('activate')).did).toEqual([]);
    names = ['old'];
    expect(await step('activate', [], true)).toMatchObject({ did: ['gone old'], result: 'done' });
  });
  it('what is not a plain read of our own site is left to the browser', () => {
    const respondWith = vi.fn(), waitUntil = vi.fn();
    for (const [url, method] of [[ORIGIN + '/help', 'POST'], ['https://other.test/help', 'GET'], ['https://other.test/help', 'POST']]) on.fetch({ request: { url, method, mode: 'navigate' }, respondWith, waitUntil });
    expect(respondWith).not.toHaveBeenCalled();
  });
});
const calls = crisisLines.filter((l) => l.href.startsWith('tel:'));

describe('the numbers never wait on the phone\'s store', () => {
  for (const at of ['/help', '/help/']) {
    it(`${at}: the kept card at once, whatever the network does`, async () => {
      for (net of ['answers', 'fails', 'never'] as Net[]) expect(await ask(at, 'navigate')).toMatchObject({ after: 0, text: 'kept /help' });
    });
    it(`${at}: the store never answers, the network does: the card from the network within 1 second`, async () => {
      store = 'never';
      const got = await ask(at, 'navigate');
      expect(got?.text).toBe('from the network');
      expect(got!.after).toBeLessThanOrEqual(1);
    });
    it(`${at}: neither answers: every number, ready to tap, within 4 seconds`, async () => {
      for (const s of ['never', 'empty'] as Store[]) for (net of ['never', 'fails'] as Net[]) {
        store = s;
        const got = await ask(at, 'navigate');
        for (const l of calls) { expect(got?.text, `store ${s}, network ${net}`).toContain(`href="${l.href}"`); expect(got!.text).toContain(l.number); }
        expect(got!.after).toBeLessThanOrEqual(4);
      }
    });
  }
  it('a page he opens: neither answers, so he is given the numbers, never a blank or a browser error', async () => {
    store = 'never'; net = 'never';
    for (const p of ['/', '/?screen=home', '/directory']) {
      const got = await ask(p, 'navigate');
      for (const l of calls) expect(got?.text, p).toContain(`href="${l.href}"`);
      expect(got!.after, p).toBeLessThanOrEqual(8);
    }
  });
});

describe('the files a page needs', () => {
  it('kept: at once, with no request', async () => {
    net = 'never';
    expect(await ask('/_app/start.js')).toMatchObject({ after: 0, text: 'kept /_app/start.js' });
  });
  it('the store never answers: from the network within 1 second', async () => {
    store = 'never';
    for (const f of ['/_app/start.js', '/_app/page.css', '/theme-boot.js']) {
      const got = await ask(f);
      expect(got?.text, f).toBe('from the network');
      expect(got!.after, f).toBeLessThanOrEqual(1);
    }
  });
  it('neither answers: it fails instead of hanging; soonest for a file the page cannot be drawn without', async () => {
    for (const s of ['never', 'empty'] as Store[]) {
      store = s; net = 'never';
      for (const [f, most] of [['/theme-boot.js', 6], ['/_app/page.css', 6], ['/_app/start.js', 21]] as const) {
        const got = await ask(f);
        expect(got?.failed, `${f}, store ${s}`).toBe(true);
        expect(got!.after, f).toBeLessThanOrEqual(most);
      }
    }
  });
  it('a kept photo or face: at once, with no request; one that never comes is given up within 10 seconds', async () => {
    for (const f of ['/look/a.avif', '/avatars/a.webp']) {
      store = 'has it'; net = 'never';
      expect(await ask(f), f).toMatchObject({ after: 0, text: `kept ${f}` });
      store = 'empty';
      expect((await ask(f))!.after, f).toBeLessThanOrEqual(10);
    }
    expect(dropped).toBe(2);
  });
  it('a picture or a face with neither: an honest empty answer, or the plain circle', async () => {
    store = 'never'; net = 'never';
    expect((await ask('/look/a.avif'))?.text).toBe('');
    expect((await ask('/avatars/a.webp'))?.text).toContain('<svg');
  });
});

describe('a store that is only slow: its late answer is used, never thrown away (supervisor review of PR 54)', () => {
  const cases = [['/help', 'navigate', '/help', 4], ['/', 'navigate', '/', 8], ['/_app/start.js', 'no-cors', '/_app/start.js', 4], ['/_app/page.css', 'no-cors', '/_app/page.css', 4], ['/theme-boot.js', 'no-cors', '/theme-boot.js', 4]] as const;
  for (const [at, mode, file, most] of cases) for (const network of ['fails', 'never', 'error page'] as Net[]) {
    it(`${at}, network ${network}: the kept copy`, async () => {
      store = 'late'; net = network;
      for (lateMs of [2000, 3000]) {
        const got = await ask(at, mode);
        expect(got?.text, `store after ${lateMs} ms`).toBe(`kept ${file}`);
        expect(got!.after).toBeLessThanOrEqual(most);
      }
    });
  }
  it('no signal: Home opens as soon as the store answers', async () => {
    store = 'late'; net = 'fails';
    expect(await ask('/', 'navigate')).toMatchObject({ after: 2.5, text: 'kept /' });
  });
  it('the network is quicker: its answer is used', async () => {
    store = 'late'; lateMs = 3000;
    for (const f of ['/help', '/_app/start.js']) expect(await ask(f, f === '/help' ? 'navigate' : 'no-cors'), f).toMatchObject({ after: 1, text: 'from the network' });
  });
  it('the store is quicker: the download is dropped, so he does not pay for the file twice', async () => {
    store = 'late'; net = 'never';
    expect((await ask('/_app/start.js'))?.text).toBe('kept /_app/start.js');
    expect(dropped).toBe(1);
  });
  it('a face or a photo: the kept one too', async () => {
    store = 'late'; net = 'fails';
    expect((await ask('/avatars/a.webp'))?.text).toBe('kept /avatars/a.webp');
    expect((await ask('/look/a.avif'))?.text).toBe('kept /look/a.avif');
  });
});

it('a new worker takes over even when the store never answers: pages wait for that step', async () => {
  store = 'never';
  let done = false;
  on.activate({ waitUntil: (p: Promise<unknown>) => { void p.then(() => { done = true; }); } });
  await vi.advanceTimersByTimeAsync(3000);
  expect(done).toBe(true);
  expect((globalThis as unknown as { self: { clients: { claim: () => void } } }).self.clients.claim).toHaveBeenCalled();
});

// L751: a browser holds every page he opens, /help included, until the worker's start-up step has ended. Firefox was seen
// to give up on /help only after a minute, with its own error page (NS_ERROR_INTERCEPTION_FAILED), never the numbers.
it('taking over open pages never answers, or fails: the start-up step still ends, within 1 second', async () => {
  const { clients } = (globalThis as unknown as { self: { clients: { claim: () => Promise<void> } } }).self;
  for (const claim of [() => never<void>(), () => Promise.reject(new Error('no'))]) {
    clients.claim = claim;
    let ended = '';
    on.activate({ waitUntil: (p: Promise<unknown>) => { void p.then(() => { ended = 'ok'; }, () => { ended = 'failed'; }); } });
    await vi.advanceTimersByTimeAsync(1000);
    expect(ended).toBe('ok');
  }
});

describe('a page he opens: which are kept for the next time without signal, and which copy he gets', () => {
  type Kept = Record<string, string>;
  /** @returns what he gets, what was kept (under which address), and where the worker looked */
  async function open(path: string, o: { status?: number; type?: string; redirected?: boolean; busy?: boolean; down?: boolean; kept?: Kept } = {}) {
    const key = (k: unknown) => typeof k === 'string' ? k : new URL((k as Request).url).pathname + new URL((k as Request).url).search, looked: string[] = [], saved: string[] = [], stay: Promise<unknown>[] = [];
    const match = async (k: unknown, opt?: { cacheName?: string }) => { looked.push(key(k) + (opt?.cacheName ? ' in ' + opt.cacheName : '')); const t = o.kept?.[key(k)]; return t === undefined ? undefined : new Response(t, { headers: { 'cache-control': 'public, max-age=86400' } }); };
    vi.stubGlobal('caches', { match, open: async (name: string) => ({ match, put: async (k: unknown, r: Response) => { saved.push(`${name}: ${key(k)} ${await r.text()}`); } }) });
    vi.stubGlobal('fetch', async () => { if (o.down) throw new TypeError('no connection'); const r = new Response('from the network', { status: o.status ?? 200, headers: o.busy ? { 'x-mcsa-busy': '1' } : {} }); Object.defineProperties(r, { type: { value: o.type ?? 'basic' }, redirected: { value: o.redirected ?? false } }); r.clone = () => new Response('from the network'); return r; });
    let answer!: Promise<Response>; on.fetch({ request: { url: ORIGIN + path, method: 'GET', mode: 'navigate' } as Request, respondWith: (p: Promise<Response>) => { answer = p; }, waitUntil: (p: Promise<unknown>) => { stay.push(p); } });
    const r = await answer; await Promise.all(stay); await vi.advanceTimersByTimeAsync(10_000); return { text: await r.text(), status: r.status, cc: r.headers.get('cache-control'), saved, looked, stay: stay.length };
  }
  const SHELL = 'mcsa-shell-test';
  it('the app under the address he opened it at; a tool under its own; the worker lives until it is stored; the network was enough, so nothing is looked for', async () => {
    expect(await open('/?screen=help')).toMatchObject({ text: 'from the network', saved: [`${SHELL}: /?screen=help from the network`], looked: [], stay: 1 });
    expect((await open('/tools')).saved).toEqual([`${SHELL}: /tools from the network`]);
  });
  it('never kept: a page opened with a question, any other page, a redirect, an error page of ours, an answer from elsewhere', async () => {
    for (const [p, o] of [['/tools?man=x', {}], ['/directory', {}], ['/signin', {}], ['/', { redirected: true }], ['/tools', { status: 404 }], ['/', { type: 'opaque' }]] as const) { const r = await open(p, o); expect([p, r.saved, r.text]).toEqual([p, [], 'from the network']); }
  });
  it('no signal: this page if it was kept, else the app, else the card; looked for once each, the app only where it is asked for', async () => {
    const all = { '/tools': 'kept tools', '/?screen=dms': 'kept dms', '/': 'kept app', '/help': 'kept card' }, down = { down: true };
    expect(await open('/tools?x=1', { ...down, kept: all })).toMatchObject({ text: 'kept tools', looked: ['/tools', '/help'] }); expect((await open('/?screen=dms', { ...down, kept: all })).text).toBe('kept dms');
    expect(await open('/?screen=x', { ...down, kept: all })).toMatchObject({ text: 'kept app', looked: ['/?screen=x', `/ in ${SHELL}`, '/help'] });
    expect(await open('/directory', { ...down, kept: all })).toMatchObject({ text: 'kept card', cc: 'no-store', looked: ['/directory', '/help'] });
  });
  it('our own busy page: his kept page first, then that page, not the card; a proxy\'s error page is never shown; a wrong address still is', async () => {
    expect((await open('/tools', { status: 503, busy: true, kept: { '/tools': 'kept tools' } })).text).toBe('kept tools'); expect(await open('/directory', { status: 503, busy: true, kept: { '/help': 'kept card' } })).toMatchObject({ text: 'from the network', status: 503 });
    expect((await open('/directory', { status: 502, kept: { '/help': 'kept card' } })).text).toBe('kept card'); expect(await open('/nowhere', { status: 404 })).toMatchObject({ text: 'from the network', status: 404 });
  });
  it('a staff page: said plainly, never the card, and never kept by the browser', async () => {
    const all = { '/expert': 'kept', '/help': 'kept card' }, headers = { status: 503, cc: 'no-store', looked: [] };
    expect(await open('/expert', { down: true, kept: all })).toMatchObject(headers); expect((await open('/expert', { down: true, kept: all })).text).toContain('No connection'); expect((await open('/expert', { status: 502, kept: all })).text).toContain('Server not answering');
  });
});

it('a picture that came is kept; an error in its place is not, so it is asked for again', async () => {
  for (const [status, saved] of [[200, 1], [404, 0]]) {
    const put = vi.fn(async () => {}); vi.stubGlobal('caches', { match: async () => undefined, open: async () => ({ put }) }); vi.stubGlobal('fetch', async () => new Response('x', { status }));
    await ask('/avatars/a.svg'); expect(put).toHaveBeenCalledTimes(saved);
  }
});
