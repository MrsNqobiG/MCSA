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
    expect(out.states.at(-1), 'F335: he is told').toBe('refused');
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
      await r.notHim(); expect(p.states.at(-1)).toBe('notSaved');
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

describe('F318: Safari cuts off what the page waits for when he taps a line, and never says so', () => {
  it.each([['a call', 'tel:'], ['a text', 'sms:'], ['WhatsApp', 'https://wa.me/'], ['another page: nothing extra', '/help']])('%s', async (what, start) => {
    vi.useFakeTimers();
    const w = globalThis as unknown as Record<string, unknown>, add = w.addEventListener, off = w.removeEventListener; let tap: ((e: unknown) => void) | undefined;
    w.addEventListener = (kind: string, fn: (e: unknown) => void) => { if (kind === 'click') tap = fn; }; w.removeEventListener = () => {};
    let tries = 0; const states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl: (() => (++tries === 1 ? new Promise(() => {}) : Promise.resolve(json(200, { ok: true })))) as unknown as typeof fetch });
    try {
      void r.start(); await vi.advanceTimersByTimeAsync(10); expect(tries).toBe(1);
      const link = { href: start + (start === '/help' ? '' : 'synthetic') };
      tap!({ target: { closest: (sel: string) => (sel.split(',').some((s) => link.href.startsWith(/\^="([^"]+)"/.exec(s)![1])) ? link : null) } });
      await vi.advanceTimersByTimeAsync(5500);
      expect(tries, 'asked again on the usual time, beside the first').toBe(what.startsWith('another') ? 1 : 2);
      if (tries === 2) expect(states.at(-1)).toBe('sent');
    } finally { r.cancel(); w.addEventListener = add; w.removeEventListener = off; vi.useRealTimers(); }
  });
});

/** F334: Safari has sometimes never answered when a page asks for its storage. His request must not wait for that. */
describe('the phone’s storage does not answer', () => {
  const page = (answers: (() => Response | Promise<Response>)[]) => {
    const states: string[] = [], bodies: any[] = [], refs: string[] = [], kept: string[] = [], removed: string[] = [];
    let land = () => {}, give = () => {};
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: (_p: string, b: { clientRef: string }) => new Promise<void>((ok, no) => { land = () => { kept.push(b.clientRef); ok(); }; give = () => no(new Error('no')); }),
      removeQueued: async (pred: (p: string, b: unknown) => boolean) => { for (const k of [...kept]) if (pred('/api/crisis/tickets', { clientRef: k })) { removed.push(k); kept.splice(kept.indexOf(k), 1); } },
      setState: (s: string) => { states.push(s); },
      fetchImpl: (async (_u: string, o: RequestInit) => { bodies.push(JSON.parse(String(o.body))); refs.push(bodies.at(-1).clientRef); return (answers.shift() ?? (() => html(502)))(); }) as never
    } as never);
    return { r, states, bodies, refs, kept, removed, land: async () => { land(); await vi.advanceTimersByTimeAsync(0); }, give: async () => { give(); await vi.advanceTimersByTimeAsync(0); } };
  };
  const ok = () => json(200, { ok: true, ticketId: 't' });
  const after = async (f: (p: ReturnType<typeof page>) => Promise<void>, answers: Parameters<typeof page>[0]) => { const p = page(answers); try { await f(p); } finally { p.r.cancel(); vi.useRealTimers(); } };

  it('it never answers: his request goes after a third of a second, once', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350);
    expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
    await vi.advanceTimersByTimeAsync(400_000); expect(p.refs).toHaveLength(1);
  }, [ok]));
  it('it never answers and there is no signal: he is told it has not gone, never that it can not be kept, and it goes when signal is back', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states.at(-1)).toBe('notYet');
    await vi.advanceTimersByTimeAsync(6500); expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1);
  }, [() => html(502), ok]));
  it('it answers late, after the request went: the copy is taken away again, and nothing goes twice', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); await p.land();
    expect(p.kept).toEqual([]); expect(p.removed).toEqual([p.refs[0]]); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
  it('it answers late and the request has not gone: it is kept, and he is told so', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states.at(-1)).toBe('notYet'); await p.land();
    expect(p.states.at(-1)).toBe('queued'); expect(p.kept).toEqual([p.refs[0]]);
  }, []));
  it('it answers while the request is on its way: kept, and taken away when the answer comes', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1500); await p.land(); expect(p.states.at(-1)).toBe('sending'); expect(p.kept).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2000); expect(p.states.at(-1)).toBe('sent'); expect(p.kept).toEqual([]);
  }, [() => new Promise<Response>((r) => setTimeout(() => r(ok()), 2000))]));
  it('it answers late, after he logged out or asked anew: that copy is taken away, so one press is never two requests', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); p.r.cancel(); await p.land();
    expect(p.kept).toEqual([]);
  }, []));
  it('it says no late: only then is he told it could not be kept', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states).not.toContain('notSaved'); await p.give(); expect(p.states.at(-1)).toBe('notSaved');
  }, []));
  it('its tries are spent and the phone still has not answered: "not sent yet" stays, whatever comes later is said', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(p.states.at(-1)).toBe('notYet'); expect(p.states).not.toContain('notSaved'); await p.land(); expect(p.states.at(-1)).toBe('queued');
  }, []));
  it('another tab logs him out before the phone has answered: it is not kept any more, and he is told so', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); p.r.keptIsGone(); expect(p.states.at(-1)).toBe('notSaved'); expect(p.r.taken()).toBe(true); await p.land(); expect(p.kept).toEqual([]); expect(p.states.at(-1)).toBe('notSaved');
  }, []));
  it('the check: when it answers at once, he waits for nothing', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
  it('"I\'m not him", and the phone does not answer: it goes at once without the name, the same one request', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.states.at(-1)).toBe('sent'); expect(p.refs).toHaveLength(1);
    void p.r.notHim(); await vi.advanceTimersByTimeAsync(350);
    expect(p.bodies).toHaveLength(2); expect(p.bodies[1]).toMatchObject({ notHim: true, clientRef: p.refs[0] }); expect(p.states.at(-1)).toBe('sentNoReply');
    await p.land(); expect(p.kept).toEqual([]);
  }, [ok, () => json(200, { ok: true, line: 'sentNoReply' })]));
  it('"I\'m not him" while the first copy is still on its way to the phone: only a copy without the name stays', async () => {
    vi.useFakeTimers(); const kept: any[] = [], lands: (() => void)[] = [], sent: any[] = [];
    const r = createHelpRequester({ enqueue: (_p: string, b: any) => new Promise<void>((done) => lands.push(() => { kept.push(b); done(); })), removeQueued: async (f: any) => { for (const b of [...kept]) if (f('/api/crisis/tickets', b)) kept.splice(kept.indexOf(b), 1); },
      setState: () => {}, fetchImpl: (async (_u: string, o: RequestInit) => { sent.push(JSON.parse(String(o.body))); throw new Error('no signal'); }) as never });
    try {
      void r.start(); await vi.advanceTimersByTimeAsync(350); expect(sent).toHaveLength(1); void r.notHim(); await vi.advanceTimersByTimeAsync(350); expect(sent.at(-1).notHim).toBe(true);
      lands[0](); await vi.advanceTimersByTimeAsync(0); expect(kept).toEqual([]); lands[1](); await vi.advanceTimersByTimeAsync(0); expect(kept).toHaveLength(1); expect(kept[0]).toMatchObject({ notHim: true, clientRef: sent[0].clientRef });
    } finally { r.cancel(); vi.useRealTimers(); }
  });
  it('F335: the team has it, and then its copy is refused: he still reads that it was sent', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.r.settledByQueue(p.refs[0], false)).toBe(true); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
});

/** "do both" (operator, 30 Nov): it went at once without his name, because the server could not tell who he is; the phone goes on, to put his name to it. */
describe('sent without his name while the sign-in check was failing', () => {
  const again = () => json(200, { ok: true, line: 'sentNoReply', again: true });
  const page = (answers: (() => Response)[]) => {
    const states: string[] = [], kept: any[] = [], refs: string[] = [];
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: async (_p: string, b: any) => { kept.push(b); }, removeQueued: async (f: any) => { for (const b of [...kept]) if (f('/api/crisis/tickets', b)) kept.splice(kept.indexOf(b), 1); }, setState: (s: string) => { states.push(s); }, askNow: () => { states.push('ASKED'); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); return (answers.shift() ?? (() => html(502)))(); }) as never
    } as never);
    return { r, states, kept, refs };
  };
  it('he reads that it went without his name; the kept copy stays; the next try puts his name to the same request', async () => {
    const p = page([again, () => json(200, { ok: true, ticketId: 't' })]);
    try {
      await p.r.start(); expect(p.states.at(-1)).toBe('sentNoReply'); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toEqual([expect.objectContaining({ clientRef: p.refs[0], went: true })]); expect(p.r.unanswered()).toBe(false);
      await vi.advanceTimersByTimeAsync(8000);
      expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1); expect(p.kept).toEqual([]);
    } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it.each([['no signal', () => html(502)], ['a no', () => json(403, { ok: false, reason: 'consent_required' })]])('then %s: the line never goes back to "not sent", and he is not asked again', async (_n, next) => {
    const p = page([again, next, next, next, next, next, next]);
    try { await p.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(p.states.slice(p.states.indexOf('sentNoReply')).every((s) => s === 'sentNoReply')).toBe(true); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('"I\'m not him" after that: it goes again so marked, only a copy without the name stays, and the line never says "not sent"', async () => {
    const p = page([again, () => html(502), () => json(200, { ok: true, line: 'sentNoReply' })]);
    try {
      await p.r.start(); await p.r.notHim(); expect(p.kept).toHaveLength(1); expect(p.kept[0]).toMatchObject({ notHim: true }); expect(p.kept[0].went).toBeUndefined();
      expect(p.states.at(-1)).toBe('sentNoReply'); await vi.advanceTimersByTimeAsync(20_000); expect(p.kept).toEqual([]); expect(p.states.slice(1).every((s) => s === 'sentNoReply')).toBe(true);
    } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('he presses again: a new request, as after any that was sent', async () => {
    const p = page([again, () => json(200, { ok: true, ticketId: 't' })]);
    try { await p.r.start(); expect(p.r.open()).toBe(false); await p.r.start(); expect(new Set(p.refs).size).toBe(2); expect(p.states.at(-1)).toBe('sent'); await vi.advanceTimersByTimeAsync(400_000); expect(p.refs).toHaveLength(2); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('the kept copy is answered while its marked one is being written: neither stays on the phone', async () => {
    const p = page([again]);
    try { await p.r.start(); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toHaveLength(1); p.r.settledByQueue(p.refs[0], true); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toEqual([]); expect(p.states.at(-1)).toBe('sent'); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
});
