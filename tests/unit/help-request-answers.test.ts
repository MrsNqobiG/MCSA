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
