import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester, WAITING } from '../../src/lib/help-request.js';

/**
 * Step 4 review (9 Nov): the in-app attempts for "I'm not safe" (help-request.js) must treat only OUR server's answer as
 * final. A proxy's HTML 400/403 page is "try again": the kept copy stays and the line says "queued", never blank. Our
 * own definite refusals still stop it, and consent_required still asks him in the moment (L133).
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });
// "no signal" is only ever said where the phone says so itself; the tests about a phone that thinks it is online set it
const onLine = (yes: boolean) => vi.stubGlobal('navigator', { onLine: yes });
beforeEach(() => onLine(false));
afterEach(() => { vi.unstubAllGlobals(); });

const html = (status: number) => new Response('<!doctype html><p>proxy</p>', { status, headers: { 'content-type': 'text/html' } });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function run(answer: () => Response) {
  const states: string[] = [];
  const removed: number[] = [];
  const asked: number[] = [];
  const r = createHelpRequester({
    enqueue: async () => {},
    removeQueued: async () => { removed.push(1); },
    setState: (s) => { states.push(s); },
    askNow: () => { asked.push(1); },
    fetchImpl: (async () => answer()) as typeof fetch
  });
  await r.start();
  const out = { states: [...states], removed: removed.length, asked: asked.length }; // before cancel(), which blanks the line
  r.cancel(); // no later attempts in a unit test
  return out;
}

describe('the in-app attempts: only our own server settles a help request', () => {
  it.each([[400, 'queuedOurs'], [403, 'queuedOurs'], [404, 'queuedOurs'], [413, 'queuedOurs'], [429, 'queuedOurs'], [500, 'queuedNotSure'], [502, 'queuedNotSure'], [503, 'queuedNotSure'], [504, 'queuedNotSure']])('a proxy\'s HTML %i: try again, the kept copy stays, the line says %s', async (status, line) => {
    const out = await run(() => html(status));
    expect(out.removed).toBe(0);
    expect(out.asked).toBe(0);
    expect(out.states.at(-1)).toBe(line);
  });
  it('our CSRF 403 (a set-up fault, not his refusal): try again, the kept copy stays', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'cross_origin', helpUrl: '/help' }));
    expect(out.removed).toBe(0);
    expect(out.states.at(-1)).toBe('queuedOurs');
  });
  it('our own 500 may have come after it was stored; our own 503 did not', async () => {
    expect((await run(() => json(500, { ok: false }))).states.at(-1)).toBe('queuedNotSure');
    expect((await run(() => json(503, { ok: false, reason: 'store_unavailable' }))).states.at(-1)).toBe('queuedOurs');
  });
  it('it went and the answer was lost on the way: the phone thinks it is online, so nobody can say it was not sent', async () => {
    const lost = () => { throw new TypeError('x'); };
    onLine(true); expect((await run(lost)).states.at(-1)).toBe('queuedNotSure');
    onLine(false); expect((await run(lost)).states.at(-1)).toBe('queued');
  });
  it('a 200 that is not ours (no ok:true): try again', async () => {
    const out = await run(() => json(200, { hello: 'world' }));
    expect(out.removed).toBe(0);
    expect(out.states).not.toContain('sent');
    expect(out.states.at(-1), 'a 200 nobody can read').toBe('queuedNotSure');
  });
  it('our server took it: sent, and the kept copy is removed', async () => {
    const out = await run(() => json(200, { ok: true, ticketId: 't' }));
    expect(out.states.at(-1)).toBe('sent');
    expect(out.removed).toBe(1);
  });
  it('our definite refusal (400): stops, the kept copy is removed, never shown as sent', async () => {
    const out = await run(() => json(400, { ok: false, helpUrl: '/help' }));
    expect(out.removed).toBe(1);
    expect(out.states).not.toContain('sent');
    expect(out.states.at(-1)).toBe('');
  });
  it('his switch was off on the server (403 consent_required): he is asked in the moment (L133)', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'consent_required', helpUrl: '/help' }));
    expect(out.asked).toBe(1);
    expect(out.removed).toBe(1);
  });
  it('only that very answer asks him: another refusal, or the same words with another number, does not', async () => {
    for (const [status, body] of [[403, { ok: false, reason: 'other', helpUrl: '/help' }], [403, { ok: false, helpUrl: '/help' }], [400, { ok: false, reason: 'consent_required', helpUrl: '/help' }], [503, { ok: false, reason: 'consent_required', helpUrl: '/help' }], [403, { reason: 'consent_required' }]] as const) expect((await run(() => json(status, body))).asked, `${status} ${JSON.stringify(body)}`).toBe(0);
  });
  it('he signs out while it is still being kept: nothing is sent', async () => {
    let kept = () => {}; const went: number[] = [];
    const r = createHelpRequester({ enqueue: () => new Promise<void>((ok) => { kept = ok; }), removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { went.push(1); return json(200, { ok: true }); }) as unknown as typeof fetch });
    const run = r.start(); r.cancel(); kept(); await run;
    expect(went).toEqual([]);
  });
  it('he was asked and said yes: never asked twice, and the question is not left open by a late answer', async () => {
    const bodies: { askedNow?: boolean }[] = [], asked: number[] = [], states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, askNow: () => { asked.push(1); },
      fetchImpl: (async (_u: string, o: { body: string }) => { bodies.push(JSON.parse(o.body)); return json(403, { ok: false, reason: 'consent_required', helpUrl: '/help' }); }) as unknown as typeof fetch });
    await r.start({ askedNow: true } as never);
    expect([bodies.map((b) => b.askedNow), asked.length]).toEqual([[true], 0]);
    r.cancel();
  });
});
vi.restoreAllMocks();

describe('F41: another man has signed in on this phone since the page was opened', () => {
  async function shared(answers: (() => Response)[]) {
    const states: string[] = [], bodies: { pageHandle?: string; clientRef: string }[] = [];
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, pageHandle: () => 'first_man',
      fetchImpl: (async (_u: string, o: { body: string }) => { bodies.push(JSON.parse(o.body)); return (answers.shift() ?? (() => html(502)))(); }) as unknown as typeof fetch
    });
    await r.start();
    return { r, states, bodies };
  }
  it('says whose page it is, and says "without your name" only when the server did that', async () => {
    const no = await shared([() => json(200, { ok: true, named: false, line: 'sentNoName' })]);
    expect(no.bodies[0].pageHandle).toBe('first_man');
    expect(no.states.at(-1)).toBe('sentNoName');
    expect((await shared([() => json(200, { ok: true, ticketId: 'x' })])).states.at(-1)).toBe('sent');
  });
  it('the live request already went, then the kept copy is refused: nothing is sent again (F43)', async () => {
    const { r, states, bodies } = await shared([() => json(200, { ok: true, named: false, line: 'sentNoReply' })]);
    r.notHisSession(bodies[0].clientRef);
    await new Promise((x) => setTimeout(x, 20));
    expect(bodies).toHaveLength(1);
    expect(states.at(-1)).toBe('sentNoReply');
  });
  it('his attempts are spent and the kept copy is refused as another man\'s: the live request goes once more, never silence', async () => {
    vi.useFakeTimers();
    try {
      const { r, states, bodies } = await shared([]);
      await vi.advanceTimersByTimeAsync(24 * 3600_000); // every scheduled attempt fails
      const spent = bodies.length;
      expect(spent, 'as many as the schedule says, and no more').toBe((await import('../../config/crisis-retry.v0.json')).default.attemptsAtSeconds.length);
      expect(states.at(-1)).toBe('queuedNotSure');
      r.notHisSession('another-ref');
      expect(bodies.length).toBe(spent);
      r.notHisSession(bodies[0].clientRef);
      await vi.advanceTimersByTimeAsync(1000);
      expect(bodies.length).toBe(spent + 1);
      expect(states.at(-1), 'nothing is kept any more, and he is told so').toBe('notSure');
      r.cancel();
    } finally { vi.useRealTimers(); }
  });
});

describe('nothing could be kept on his phone: the line says only what is known', () => {
  const words = async (key: string) => (await import('../../config/copy-overrides.v0.json')).default.additions[key as 'ticketNotSaved'].value;
  async function lost(fetchImpl: typeof fetch) {
    const states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => { throw new Error('storage is full'); }, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl });
    const run = r.start();
    return { r, states, run };
  }
  it('nobody could be reached: "no connection"', async () => {
    const { r, states, run } = await lost(async () => { throw new TypeError('x'); }); await run; r.cancel();
    expect(states.at(-2)).toBe('notSaved');
    expect(await words('ticketNotSaved')).toContain('no connection');
  });
  it.each([['a page from something on the way', () => html(502), 'notSure'], ['our own "not now"', () => json(503, { ok: false, reason: 'store_unavailable' }), 'notTaken'], ['turned away', () => html(413), 'notTaken']])('something answered, %s: not his signal', async (_w, answer, line) => {
    const { r, states, run } = await lost(async () => answer()); await run; r.cancel();
    expect(states.at(-2)).toBe(line);
    expect(await words('ticketNotTaken')).not.toContain('connection');
  });
  it('no answer in time: it may have gone, so it never says that it did not', async () => {
    vi.useFakeTimers();
    try {
      const { r, states, run } = await lost(((_u: string, o: RequestInit) => new Promise((_ok, no) => { o.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); })) as unknown as typeof fetch);
      await vi.advanceTimersByTimeAsync(12_000); await run; r.cancel();
      expect(states.at(-2)).toBe('notSure');
      expect(await words('ticketNotSure')).toMatch(/^We can't tell if it was sent/);
    } finally { vi.useRealTimers(); }
  });
  it('one try got no answer in time, the next surely failed: the first may still have arrived, so it never says "not sent"', async () => {
    vi.useFakeTimers();
    try {
      let n = 0, keeps = true;
      const states: string[] = [], late = (o: RequestInit) => new Promise<Response>((_ok, no) => { o.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); });
      const fetchImpl = (async (_u: string, o: RequestInit) => { if (++n === 1) return late(o); throw new TypeError('no signal'); }) as unknown as typeof fetch;
      const make = () => createHelpRequester({ enqueue: async () => { if (!keeps) throw new Error('storage is full'); }, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl });
      keeps = false;
      const r = make(), run = r.start();
      await vi.advanceTimersByTimeAsync(12_000); await run; await vi.advanceTimersByTimeAsync(60_000);
      expect([n > 1, states.at(-1)]).toEqual([true, 'notSure']); r.cancel();
      // kept on the phone, and then a log-out in another tab takes the copy: the same
      n = 0; keeps = true; states.length = 0;
      const k = make(), kept = k.start();
      await vi.advanceTimersByTimeAsync(12_000); await kept; expect(states.at(-1)).toBe('queuedNotSure');
      k.keptIsGone(); expect(states.at(-1)).toBe('notSure'); k.cancel();
    } finally { vi.useRealTimers(); }
  });
  it('each line sends him to a number, and each state has its line on the screen', async () => {
    const wire = (await import('node:fs')).readFileSync('src/lib/mockup-runtime/wire.js', 'utf8');
    for (const [state, key] of [['notSaved', 'ticketNotSaved'], ['notTaken', 'ticketNotTaken'], ['notSure', 'ticketNotSure'], ['queuedOurs', 'ticketQueuedOurs'], ['queuedNotSure', 'ticketQueuedNotSure'], ['nameStays', 'ticketNameStays'], ['notTried', 'ticketNotTried']]) {
      expect(await words(key)).toContain('Please use a number above now.');
      expect(wire).toContain(`${state}: '${key}'`);
    }
  });
  it('goNow gives back its end, also when there is nothing to send, so the report waits for it', async () => {
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, fetchImpl: async () => html(502) });
    await expect(r.goNow()).resolves.toBeUndefined();
    await r.start(); let ended = false;
    const p = r.goNow().then(() => { ended = true; }); expect(ended).toBe(false); await p; expect(ended).toBe(true); r.cancel();
  });
});

describe('what goes out, and when', () => {
  const NOW = Date.UTC(2026, 11, 27, 6), online: (() => void)[] = [];
  async function app(answer: () => Response | Promise<Response>, over: object = {}) {
    vi.useFakeTimers({ now: NOW });
    const before = g.window; g.window = { addEventListener: (n: string, f: () => void) => { if (n === 'online') online.push(f); }, removeEventListener: (n: string, f: () => void) => { if (n === 'online') online.splice(online.indexOf(f), 1); } };
    const sent: { url: string; method: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [], states: string[] = [], kept: unknown[] = [];
    const fetchImpl = (async (url: string, o: { method: string; headers: Record<string, string>; body: string }) => { sent.push({ url, method: o.method, headers: o.headers, body: JSON.parse(o.body) }); return answer(); }) as unknown as typeof fetch;
    vi.stubGlobal('fetch', fetchImpl); // the app passes none: it must find the browser's own
    const r = createHelpRequester({ enqueue: async (path: string, body: unknown) => { kept.push([path, body]); }, removeQueued: async () => {}, setState: (s: string) => { states.push(s); }, ...over });
    return { r, sent, states, kept, end: () => { r.cancel(); g.window = before; online.length = 0; vi.unstubAllGlobals(); vi.useRealTimers(); } };
  }
  it('the whole request, exactly, and the same one is what the phone keeps', async () => {
    const a = await app(() => html(502), { pageHandle: () => 'his_page' });
    try {
      await a.r.start();
      const clientRef = a.sent[0].body.clientRef;
      expect(clientRef).toMatch(/^[0-9a-f-]{36}$/);
      expect(a.sent).toEqual([{ url: '/api/crisis/tickets', method: 'POST', headers: { 'content-type': 'application/json' }, body: { source: 'help', hint: 'not_safe', clientRef, consented: true, attemptedSeconds: 0, pageHandle: 'his_page' } }]);
      expect(a.kept).toEqual([['/api/crisis/tickets', { source: 'help', hint: 'not_safe', clientRef, consented: true, tappedAt: NOW }]]);
      await a.r.start(); expect(a.sent, 'a second tap is the same request').toHaveLength(1);
      vi.setSystemTime(NOW + 95_000); await a.r.goNow();
      expect(a.sent[1].body).toMatchObject({ clientRef, attemptedSeconds: 95 });
      expect(a.sent[1].body).not.toHaveProperty('ageUnknown');
      vi.setSystemTime(NOW - 3600_000); await a.r.goNow();
      expect(a.sent[2].body).toMatchObject({ clientRef, ageUnknown: true }); expect(a.sent[2].body).not.toHaveProperty('attemptedSeconds');
    } finally { a.end(); }
  });
  it('the lines that mean "not answered yet", as the log-out and a second press read them', () => { expect(WAITING).toEqual(['sending', 'queued', 'queuedOurs', 'queuedNotSure', 'nameStays']); });
  it('with the team already under the name he says is not his: said so, and it is tried again; the reason alone counts', async () => {
    const said = async (body: object) => { const a = await app(() => json(503, body)); try { await a.r.start(); return a.states.at(-1); } finally { a.end(); } };
    expect([await said({ ok: false, reason: 'with_team' }), await said({ ok: false, reason: 'busy' }), await said({ ok: false })]).toEqual(['nameStays', 'queuedOurs', 'queuedOurs']);
  });
  it('a page that never learnt his name, and somebody else is named here since he pressed: it goes without a name; he himself: as his', async () => {
    let here = ''; const a = await app(() => html(502), { whoIsHere: () => here });
    try {
      here = 'he'; await a.r.start({ askedNow: true }); await a.r.goNow(); here = ''; await a.r.goNow(); expect(a.sent.map((s) => [s.body.askedNow, s.body.notHim])).toEqual(Array(3).fill([true, undefined]));
      here = 'another'; await a.r.goNow(); expect([a.sent[3].body.askedNow, a.sent[3].body.notHim]).toEqual([undefined, true]);
    } finally { a.end(); }
  });
  it('no answer after his twelve seconds: the try is given up; an answer in time leaves no clock behind', async () => {
    const signals: AbortSignal[] = [], a = await app(() => html(502));
    const over = (reply: () => Promise<Response>) => { vi.stubGlobal('fetch', (async (_: string, o: { signal: AbortSignal }) => { signals.push(o.signal); return reply(); }) as unknown as typeof fetch); };
    try { over(async () => json(200, { ok: true, ticketId: 't' })); await a.r.start(); await vi.advanceTimersByTimeAsync(60_000); expect(signals.map((s) => s.aborted)).toEqual([false]); } finally { a.end(); }
  });
  it('he said yes in the moment: that goes with it, live and kept', async () => {
    const a = await app(() => json(403, { ok: false, reason: 'consent_required' }), { askNow: () => { throw new Error('asked twice'); } });
    try {
      await a.r.start({ askedNow: true });
      expect([a.sent[0].body.askedNow, (a.kept[0] as [string, object])[1]]).toEqual([true, expect.objectContaining({ askedNow: true })]);
      expect(a.states).toEqual(['sending', '']);
    } finally { a.end(); }
  });
  it('signal comes back: the next try is brought forward, not added; once it is sent nothing more goes', async () => {
    let up = false;
    const a = await app(() => (up ? json(200, { ok: true, ticketId: 't' }) : html(502)));
    try {
      await a.r.start();
      const back = online[0];
      back(); await vi.advanceTimersByTimeAsync(0); expect(a.sent).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(7_000); // the try first planned at 5 s was replaced by one 10 s on
      expect(a.sent).toHaveLength(2);
      up = true; back(); await vi.advanceTimersByTimeAsync(0);
      expect([a.sent.length, a.states.at(-1), online.length]).toEqual([3, 'sent', 0]);
      back(); await vi.advanceTimersByTimeAsync(3600_000); expect(a.sent).toHaveLength(3);
    } finally { a.end(); }
  });
  it('"go now" while one is on its way adds none; with nothing to send it says nothing; and it says "sending"', async () => {
    let go = () => {};
    const a = await app(() => new Promise<Response>((ok) => { go = () => ok(html(502)); }));
    try {
      await a.r.goNow(); expect([a.sent.length, a.states]).toEqual([0, []]);
      const first = a.r.start(); await vi.advanceTimersByTimeAsync(0);
      await a.r.goNow(); expect([a.sent.length, a.states]).toEqual([1, ['sending']]);
      go(); await first;
      const second = a.r.goNow(); expect(a.states.at(-1)).toBe('sending'); await vi.advanceTimersByTimeAsync(0); go(); await second;
      expect([a.sent.length, a.states.at(-1)]).toEqual([2, 'queuedNotSure']);
    } finally { a.end(); }
  });
});

describe('another tab logs him out and what this phone kept is gone (F261)', () => {
  type W = { addEventListener: (k: string, f: () => void) => void; removeEventListener: (k: string, f: () => void) => void };
  async function page(enqueue: () => Promise<void> = async () => {}) {
    const on = new Set<() => void>(), was = g.window, states: string[] = [], refs: string[] = []; let up = false;
    g.window = { addEventListener: (_k, f) => { on.add(f); }, removeEventListener: (_k, f) => { on.delete(f); } } as W;
    const r = createHelpRequester({ enqueue, removeQueued: async () => {}, setState: (x) => { states.push(x); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); if (!up) throw new Error('no signal'); return json(200, { ok: true, line: 'sentNoReply' }); }) as unknown as typeof fetch });
    return { r, states, refs, signal: () => { up = true; for (const f of [...on]) f(); }, listeners: () => on.size, end: () => { r.cancel(); g.window = was; } };
  }
  it('it was kept: he is told at once that it is not, it goes when signal is back, though every attempt was spent', async () => {
    vi.useFakeTimers(); const p = await page();
    try {
      await p.r.start(); expect(p.states.at(-1)).toBe('queued');
      await vi.advanceTimersByTimeAsync(24 * 3600_000);
      p.r.keptIsGone(); await vi.advanceTimersByTimeAsync(100);
      expect(p.states.at(-1)).toBe('notSaved');
      await vi.advanceTimersByTimeAsync(24 * 3600_000); expect(p.states.at(-1)).toBe('notSaved');
      p.signal(); await vi.advanceTimersByTimeAsync(100);
      expect(p.states.at(-1)).toBe('sentNoReply'); expect(new Set(p.refs).size, 'one request, however often it was tried').toBe(1); expect(p.listeners()).toBe(0);
    } finally { p.end(); vi.useRealTimers(); }
  });
  it('it goes while it is being kept: never "saved"', async () => {
    let done = () => {}; const p = await page(() => new Promise<void>((ok) => { done = ok; }));
    try { const s = p.r.start(); p.r.keptIsGone(); done(); await s; expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved'); } finally { p.end(); }
  });
  it('a second press after it was spent is a new try, and the old one is over', async () => {
    vi.useFakeTimers(); const p = await page(async () => { throw new Error('emptied meanwhile'); });
    try {
      await p.r.start(); await vi.advanceTimersByTimeAsync(24 * 3600_000); const n = p.refs.length;
      await p.r.start(); expect(p.refs.length).toBe(n + 1); expect(p.listeners()).toBe(1);
      p.signal(); await vi.advanceTimersByTimeAsync(100); expect(p.refs.length).toBe(n + 2); expect(p.states.at(-1)).toBe('sentNoReply');
    } finally { p.end(); vi.useRealTimers(); }
  });
  it('the queue had already delivered it when it went: it is never sent again with signal', async () => {
    const p = await page();
    try { await p.r.start(); const n = p.refs.length; p.r.keptIsGone(); expect(p.r.settledByQueue(p.refs[0], true, 'sent')).toBe(true); p.signal(); await new Promise((ok) => setTimeout(ok, 20)); expect(p.refs).toHaveLength(n); expect(p.states.at(-1)).toBe('sent'); expect(p.listeners()).toBe(0); } finally { p.end(); }
  });
  it('already sent, or nothing asked: nothing changes', async () => {
    const p = await page(); try { p.r.keptIsGone(); expect(p.states).toEqual([]); p.signal(); await p.r.start(); p.r.keptIsGone(); expect(p.states.at(-1)).toBe('sentNoReply'); expect(p.refs).toHaveLength(1); } finally { p.end(); }
  });
});

describe('N20 joined with F261: "it isn\'t me" on a page where another tab has logged him out', () => {
  /** a page with no signal until `ok` is set; every kept copy and every send is written down */
  function page() {
    const states: string[] = [], sent: { notHim?: boolean; clientRef: string }[] = [], kept: { notHim?: boolean }[] = [], on = new Set<() => void>();
    const was = g.window; const p = { states, sent, kept, ok: false, gate: null as Promise<void> | null };
    g.window = { addEventListener: (_: string, l: () => void) => on.add(l), removeEventListener: (_: string, l: () => void) => on.delete(l) };
    const r = createHelpRequester({
      enqueue: async (_p: string, b: { notHim?: boolean }) => { if (p.gate) await p.gate; kept.push(b); }, removeQueued: async () => { kept.length = 0; }, setState: (s) => { states.push(s); },
      fetchImpl: (async (_u: string, o: { body: string }) => { if (!p.ok) throw new Error('no signal'); sent.push(JSON.parse(o.body)); return json(200, { ok: true, ticketId: 't' }); }) as unknown as typeof fetch
    });
    return { p, r, signal: async () => { for (const l of [...on]) l(); await new Promise((ok) => setTimeout(ok, 10)); }, end: () => { r.cancel(); g.window = was; } };
  }
  it('logged out first: nothing is kept on the phone again, he is not told it is saved, and it goes when signal is back', async () => {
    const { p, r, signal, end } = page();
    try {
      await r.start(); expect(p.states.at(-1)).toBe('queued'); p.kept.length = 0; r.keptIsGone(); p.states.length = 0;
      await r.notHim(); expect(p.kept).toEqual([]); expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved');
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(p.states.at(-1)).toBe('sent');
    } finally { end(); }
  });
  it('the queue answers for the first copy, under the name he says is not his: the marked one is still to go, and the line says whose name may be there', async () => {
    const { p, r, signal, end } = page();
    try {
      expect(r.settledByQueue('x', true)).toBe(false); await r.start(); await r.notHim(); const ref = r.ref()!; p.states.length = 0;
      expect([r.settledByQueue('another', true), r.settledByQueue(ref, false), p.states]).toEqual([false, true, []]); // refused: nothing is there under any name
      expect([r.settledByQueue(ref, true), p.states]).toEqual([true, ['nameStays']]); expect(r.unanswered()).toBe(true);
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(p.states.at(-1)).toBe('sent');
      p.states.length = 0; expect([r.settledByQueue(ref, true), p.states], 'answered already: the line stands').toEqual([true, []]);
    } finally { end(); }
  });
  it('it comes while the marked one is on its way: that one speaks when it is known; and he says "not me" only after the first was taken', async () => {
    const one = page();
    try {
      await one.r.start(); await one.r.notHim(); one.p.states.length = 0; const back = one.signal(); one.p.states.length = 0;
      expect([one.r.settledByQueue(one.r.ref(), true), one.p.states]).toEqual([true, []]); await back; expect(one.p.states.at(-1)).toBe('nameStays');
    } finally { one.end(); }
    const two = page();
    try { await two.r.start(); two.r.settledByQueue(two.r.ref(), true); await two.r.notHim(); expect(two.p.states.at(-1)).toBe('nameStays'); } finally { two.end(); }
    const none = page();
    try { await none.r.start(); none.r.settledByQueue(none.r.ref(), false); await none.r.notHim(); expect(none.p.states.at(-1)).not.toBe('nameStays'); } finally { none.end(); }
  });
  it('the marked copy itself is answered: that is the answer', async () => {
    const { p, r, signal, end } = page();
    try { await r.start(); await r.notHim(); expect(r.settledByQueue(r.ref(), true, 'sentNoReply', { notHim: true })).toBe(true); expect(p.states.at(-1)).toBe('sentNoReply'); p.ok = true; await signal(); expect(p.sent).toEqual([]); } finally { end(); }
  });
  it('logged out while the marked copy is being kept: never told it is saved', async () => {
    const { p, r, end } = page(); let open = () => {};
    try {
      await r.start(); p.states.length = 0; p.gate = new Promise((ok) => { open = () => ok(); });
      const n = r.notHim(); await new Promise((ok) => setTimeout(ok, 5)); r.keptIsGone(); open(); await n;
      expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved');
    } finally { end(); }
  });
  it('it had gone under that name, and the phone would keep nothing: the marked one still goes when signal is back', async () => {
    const { p, r, signal, end } = page();
    try {
      p.ok = true; await r.start(); expect(p.states.at(-1)).toBe('sent'); p.ok = false; r.keptIsGone(); p.gate = Promise.reject(new Error('full')); p.gate.catch(() => {});
      await r.notHim(); expect(p.states.at(-1), 'the team has it, and the name may still be on it').toBe('nameStays');
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim ?? false)).toEqual([false, true]); expect(new Set(p.sent.map((b) => b.clientRef)).size).toBe(1);
    } finally { end(); }
  });
  it('the tries are spent as well: it still goes when signal is back', async () => {
    vi.useFakeTimers(); const { p, r, signal, end } = page();
    try {
      p.ok = true; await r.start(); p.ok = false; p.gate = Promise.reject(new Error('full')); p.gate.catch(() => {}); await r.notHim();
      await vi.advanceTimersByTimeAsync(60 * 60_000); p.ok = true; await vi.advanceTimersByTimeAsync(60 * 60_000); expect(p.sent.length).toBe(1);
      vi.useRealTimers(); r.keptIsGone(); await signal(); expect(p.sent.length).toBe(2);
    } finally { vi.useRealTimers(); end(); }
  });
  it('logged out while the marked copy is being kept: that copy does not stay on the phone', async () => {
    const { p, r, end } = page(); let open = () => {};
    try {
      await r.start(); p.gate = new Promise((ok) => { open = () => ok(); });
      const n = r.notHim(); await new Promise((ok) => setTimeout(ok, 5)); r.keptIsGone(); open(); await n;
      expect(p.kept).toEqual([]);
    } finally { end(); }
  });
  it.each([['is kept', false], ['can not be kept', true]])('the queue delivered it while this page\'s own try was still on its way, then "it isn\'t me", which %s: the marked one goes at once', async (_, full) => {
    const states: string[] = [], sent: { notHim?: boolean; clientRef: string }[] = [], was = g.window; let land = () => {};
    g.window = { addEventListener() {}, removeEventListener() {} };
    const r = createHelpRequester({
      enqueue: async (_p: string, b: { notHim?: boolean }) => { if (full && b.notHim) throw new Error('full'); }, removeQueued: async () => {}, setState: (x) => { states.push(x); },
      fetchImpl: (async (_u: string, o: { body: string }) => { sent.push(JSON.parse(o.body)); if (sent.length === 1) await new Promise<void>((ok) => { land = ok; }); return json(200, { ok: true, line: sent.length === 1 ? 'sent' : 'sentNoName' }); }) as unknown as typeof fetch
    });
    try {
      const first = r.start(); await new Promise((ok) => setTimeout(ok, 5)); expect(sent).toHaveLength(1);
      r.settledByQueue(r.ref(), true, 'sent'); await r.notHim(); land(); await first; await new Promise((ok) => setTimeout(ok, 5));
      expect(sent.map((b) => b.notHim ?? false)).toEqual([false, true]); expect(new Set(sent.map((b) => b.clientRef)).size).toBe(1); expect(states.at(-1)).toBe('sentNoName');
    } finally { r.cancel(); g.window = was; }
  });
});
