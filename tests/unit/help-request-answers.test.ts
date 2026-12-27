import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/**
 * Step 4 review (9 Nov): the in-app attempts for "I'm not safe" (help-request.js) must treat only OUR server's answer as
 * final. A proxy's HTML 400/403 page is "try again": the kept copy stays and the line says "queued", never blank. Our
 * own definite refusals still stop it, and consent_required still asks him in the moment (L133).
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });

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
  it.each([400, 403, 404, 413, 429, 502])('a proxy\'s HTML %i: try again, the kept copy stays, the line says queued', async (status) => {
    const out = await run(() => html(status));
    expect(out.removed).toBe(0);
    expect(out.asked).toBe(0);
    expect(out.states.at(-1)).toBe('queued');
  });
  it('our CSRF 403 (a set-up fault, not his refusal): try again, the kept copy stays', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'cross_origin', helpUrl: '/help' }));
    expect(out.removed).toBe(0);
    expect(out.states.at(-1)).toBe('queued');
  });
  it('a 200 that is not ours (no ok:true): try again', async () => {
    const out = await run(() => json(200, { hello: 'world' }));
    expect(out.removed).toBe(0);
    expect(out.states).not.toContain('sent');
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
      expect(states.at(-1)).toBe('queued');
      r.notHisSession('another-ref');
      expect(bodies.length).toBe(spent);
      r.notHisSession(bodies[0].clientRef);
      await vi.advanceTimersByTimeAsync(1000);
      expect(bodies.length).toBe(spent + 1);
      expect(states.at(-1), 'nothing is kept any more, and he is told so').toBe('notTaken');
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
  it.each([502, 503])('something answered %i: not his signal', async (status) => {
    const { r, states, run } = await lost(async () => html(status)); await run; r.cancel();
    expect(states.at(-2)).toBe('notTaken');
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
  it('each line sends him to a number, and each state has its line on the screen', async () => {
    const wire = (await import('node:fs')).readFileSync('src/lib/mockup-runtime/wire.js', 'utf8');
    for (const [state, key] of [['notSaved', 'ticketNotSaved'], ['notTaken', 'ticketNotTaken'], ['notSure', 'ticketNotSure']]) {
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
      expect([a.sent.length, a.states.at(-1)]).toEqual([2, 'queued']);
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
