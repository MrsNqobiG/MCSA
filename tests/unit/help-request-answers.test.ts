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
    expect(out.states.at(-1), 'he is told, under the numbers (F282)').toBe('refused');
  });
  it('his switch was off on the server (403 consent_required): he is asked in the moment (L133)', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'consent_required', helpUrl: '/help' }));
    expect(out.asked).toBe(1);
    expect(out.removed).toBe(1);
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
      expect(states.at(-1)).toBe('queued');
      r.notHisSession('another-ref');
      expect(bodies.length).toBe(spent);
      r.notHisSession(bodies[0].clientRef);
      await vi.advanceTimersByTimeAsync(1000);
      expect(bodies.length).toBe(spent + 1);
      expect(states.at(-1), 'nothing is kept any more, and he is told so').toBe('notSaved');
      r.cancel();
    } finally { vi.useRealTimers(); }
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
  it('its next try is on its way when the kept copy goes: "sending", never "saved", and then what became of it', async () => {
    vi.useFakeTimers(); let answer = (_: Response) => {}, n = 0; const states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (x: string) => { states.push(x); }, fetchImpl: (() => new Promise<Response>((ok) => { n++; answer = ok; })) as never } as never);
    try {
      void r.start(); await vi.advanceTimersByTimeAsync(10); answer(html(502)); await vi.advanceTimersByTimeAsync(7000);
      expect([n, states.at(-1)]).toEqual([2, 'queued']);
      r.keptIsGone(); expect(states.at(-1)).toBe('sending');
      answer(html(502)); await vi.advanceTimersByTimeAsync(10); expect(states.at(-1)).toBe('notSaved');
    } finally { r.cancel(); vi.useRealTimers(); }
  });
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

/** "do both" (operator, 30 Nov): it went at once without his name, because the server could not tell who he is; the phone goes on, to put his name to it. */
describe('sent without his name while the sign-in check was failing', () => {
  const again = () => json(200, { ok: true, line: 'sentNoReply', again: true });
  const page = (answers: (() => Response)[]) => {
    const states: string[] = [], went: string[] = [], removed: number[] = [], refs: string[] = [];
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async () => { removed.push(1); }, markWent: async (ref: string) => { went.push(ref); }, setState: (s: string) => { states.push(s); }, askNow: () => { states.push('ASKED'); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); return (answers.shift() ?? (() => html(502)))(); }) as never
    } as never);
    return { r, states, went, removed, refs };
  };
  it('he reads that it went without his name; the kept copy stays; the next try puts his name to the same request', async () => {
    const p = page([again, () => json(200, { ok: true, ticketId: 't' })]);
    try {
      await p.r.start(); expect(p.states.at(-1)).toBe('sentNoReply'); expect(p.removed).toEqual([]); expect(p.went).toEqual([p.refs[0]]);
      await vi.advanceTimersByTimeAsync(8000);
      expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1); expect(p.removed).toEqual([1]);
    } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it.each([['no signal', () => html(502)], ['a no', () => json(403, { ok: false, reason: 'consent_required' })]])('then %s: the line never goes back to "not sent", and he is not asked again', async (_n, next) => {
    const p = page([again, next, next, next, next, next, next]);
    try { await p.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(p.states.slice(p.states.indexOf('sentNoReply')).every((s) => s === 'sentNoReply')).toBe(true); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
});

describe('F282: a refused request is never passed over in silence', () => {
  it('the kept copy is refused: the page says so; when it had already gone without his name, it does not', async () => {
    for (const [first, want] of [[() => html(502), 'refused'], [() => json(200, { ok: true, line: 'sentNoReply', again: true }), 'sentNoReply']] as const) {
      const states: string[] = [], refs: string[] = [];
      const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s: string) => { states.push(s); },
        fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); return first(); }) as never } as never);
      await r.start(); r.settledByQueue(refs[0], false); expect(states.at(-1)).toBe(want); r.cancel();
    }
  });
});

/** F285 (supervisor, 26 Dec): Safari has sometimes never answered when a page asks for its storage. His request must not wait for that. */
describe('the phone’s storage does not answer', () => {
  const page = (answers: (() => Response | Promise<Response>)[]) => {
    const states: string[] = [], refs: string[] = [], went: string[] = [], kept: string[] = [], removed: string[] = [];
    let land = () => {}, give = () => {};
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: (_p: string, b: { clientRef: string }) => new Promise<void>((ok, no) => { land = () => { kept.push(b.clientRef); ok(); }; give = () => no(new Error('no')); }),
      removeQueued: async (pred: (p: string, b: unknown) => boolean) => { for (const k of [...kept]) if (pred('/api/crisis/tickets', { clientRef: k })) { removed.push(k); kept.splice(kept.indexOf(k), 1); } },
      markWent: async (x: string) => { went.push(x); }, setState: (s: string) => { states.push(s); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); return (answers.shift() ?? (() => html(502)))(); }) as never
    } as never);
    return { r, states, refs, went, kept, removed, land: async () => { land(); await vi.advanceTimersByTimeAsync(0); }, give: async () => { give(); await vi.advanceTimersByTimeAsync(0); } };
  };
  const ok = () => json(200, { ok: true, ticketId: 't' });
  const after = async (f: (p: ReturnType<typeof page>) => Promise<void>, answers: Parameters<typeof page>[0]) => { const p = page(answers); try { await f(p); } finally { p.r.cancel(); vi.useRealTimers(); } };

  it('it never answers: his request goes within about a second, once', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100);
    expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
    await vi.advanceTimersByTimeAsync(400_000); expect(p.refs).toHaveLength(1);
  }, [ok]));
  it('it never answers and there is no signal: he is told it is not kept, and it goes when signal is back', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); expect(p.states.at(-1)).toBe('notSaved');
    await vi.advanceTimersByTimeAsync(6500); expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1);
  }, [() => html(502), ok]));
  it('it answers late, after the request went: the copy is taken away again, and nothing goes twice', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); await p.land();
    expect(p.kept).toEqual([]); expect(p.removed).toEqual([p.refs[0]]); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
  it('it answers late and the request has not gone: it is kept, and he is told so', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); expect(p.states.at(-1)).toBe('notSaved'); await p.land();
    expect(p.states.at(-1)).toBe('queued'); expect(p.kept).toEqual([p.refs[0]]);
  }, []));
  it('it answers while the request is on its way: kept, and taken away when the answer comes', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1500); await p.land(); expect(p.states.at(-1)).toBe('sending'); expect(p.kept).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2000); expect(p.states.at(-1)).toBe('sent'); expect(p.kept).toEqual([]);
  }, [() => new Promise<Response>((r) => setTimeout(() => r(ok()), 2000))]));
  it('it answers late, after it went without his name: the copy stays, marked as gone', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); p.went.length = 0; await p.land();
    expect(p.kept).toHaveLength(1); expect(p.went).toEqual([p.refs[0]]); expect(p.states.at(-1)).toBe('sentNoReply');
  }, [() => json(200, { ok: true, line: 'sentNoReply', again: true })]));
  it('it answers late, after he logged out or asked anew: that copy is taken away, so one press is never two requests', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); p.r.cancel(); await p.land();
    expect(p.kept).toEqual([]);
  }, []));
  it('it says no late: nothing changes', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1100); await p.give(); expect(p.states.at(-1)).toBe('notSaved');
  }, []));
  it('the check: when it answers at once, he waits for nothing', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
});
