import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRequestWatch } from '../../src/lib/request-watch.js';
import { createHelpRequester } from '../../src/lib/help-request.js';

/**
 * F82 — N21 on his phone: a short, bounded list of looks at where his request is, only while the help screen is up; a
 * failed look changes nothing on screen. N20: "I'm not <handle>" on the same request, whatever state it is in.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeEach(() => { vi.useFakeTimers(); had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterEach(() => { vi.useRealTimers(); g.window = had; });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function watch(answers: (() => Response | Promise<Response>)[], up = () => true) {
  const seen: { state: string; at: number }[] = [];
  let calls = 0;
  const w = createRequestWatch({ atSeconds: [5, 30, 90], up, set: (s) => { seen.push(s); }, fetchImpl: (async () => { const a = answers[Math.min(calls++, answers.length - 1)]; return a(); }) as typeof fetch });
  return { w, seen, calls: () => calls };
}

describe('where his request is (N21)', () => {
  it('looks at the listed times and then stops: never a loop', async () => {
    const t = watch([() => json(200, { ok: true, state: 'waiting' })]);
    t.w.start('r');
    await vi.advanceTimersByTimeAsync(4 * 3600_000);
    expect(t.calls()).toBe(3);
  });
  it('a failed look, a proxy page or an unknown word changes nothing on screen', async () => {
    const t = watch([() => json(200, { ok: true, state: 'taken' }), () => { throw new Error('no signal'); }, () => new Response('<p>proxy</p>', { status: 200 })]);
    t.w.start('r');
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(t.seen.map((s) => s.state)).toEqual(['taken']);
    const odd = watch([() => json(200, { ok: true, state: 'on_his_way' })]);
    odd.w.start('r');
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(odd.seen).toEqual([]);
  });
  it('nothing is asked while he is on another screen; coming back looks once', async () => {
    let up = false;
    const t = watch([() => json(200, { ok: true, state: 'waiting' })], () => up);
    t.w.start('r');
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(t.calls()).toBe(0);
    up = true;
    await t.w.look();
    expect(t.calls()).toBe(1);
  });
  it('F82 DEFECT: a page that asks for a look at every redraw still sends one, not a stream; his own tap always looks', async () => {
    const t = watch([() => json(200, { ok: true, state: 'waiting' })]);
    t.w.start('r');
    for (let i = 0; i < 200; i++) { await t.w.look(); await vi.advanceTimersByTimeAsync(10); }
    expect(t.calls()).toBe(1);
    await t.w.look(true);
    expect(t.calls()).toBe(2);
  });
  it('two looks at once are one request; after stop or a newer request an old answer is dropped', async () => {
    let answer!: (r: Response) => void;
    const t = watch([() => new Promise<Response>((r) => { answer = r; })]);
    t.w.start('r');
    void t.w.look(); void t.w.look();
    expect(t.calls()).toBe(1);
    t.w.stop();
    answer(json(200, { ok: true, state: 'taken' }));
    await vi.advanceTimersByTimeAsync(10);
    expect(t.seen).toEqual([]);
    await t.w.look();
    expect(t.calls()).toBe(1); // stopped: nothing to ask about
  });
});

describe('"I\'m not <handle>" (N20)', () => {
  function requester(answer: (n: number) => Response | Promise<Response>, opts: { queue?: 'fails' } = {}) {
    const bodies: Record<string, unknown>[] = [], kept: Record<string, unknown>[] = [], states: string[] = [];
    const r = createHelpRequester({
      enqueue: async (_p, b) => { if (opts.queue) throw new Error('full'); kept.push(b); },
      removeQueued: async (pred) => { for (let i = kept.length - 1; i >= 0; i--) if (pred('/api/crisis/tickets', kept[i])) kept.splice(i, 1); },
      setState: (s) => { states.push(s); },
      fetchImpl: (async (_u: string, i: RequestInit) => { bodies.push(JSON.parse(String(i.body))); return answer(bodies.length); }) as typeof fetch
    });
    return { r, bodies, kept, states };
  }
  it('asked first: one request, marked, and never marked as asked-now consent', async () => {
    const t = requester(() => json(200, { ok: true, line: 'sentNoReply' }));
    await t.r.start({ notHim: true });
    expect(t.bodies).toHaveLength(1);
    expect(t.bodies[0]).toMatchObject({ notHim: true });
    expect(t.bodies[0]).not.toHaveProperty('askedNow');
    expect(t.states.at(-1)).toBe('sentNoReply');
  });
  it('after it went as his: the same request again, marked', async () => {
    const t = requester((n) => json(200, n === 1 ? { ok: true, ticketId: 't' } : { ok: true, line: 'sentNoReply' }));
    await t.r.start();
    await t.r.notHim();
    expect(t.bodies).toHaveLength(2);
    expect(t.bodies[1]).toMatchObject({ clientRef: t.bodies[0].clientRef, notHim: true });
    expect(t.states.at(-1)).toBe('sentNoReply');
    expect(t.kept).toEqual([]);
  });
  it('with no signal: the kept copy is marked, so it can never go later under that name', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const t = requester(() => { throw new Error('no signal'); });
    await t.r.start();
    expect(t.kept[0]).not.toHaveProperty('notHim');
    await t.r.notHim();
    expect(t.kept).toHaveLength(1);
    expect(t.kept[0]).toMatchObject({ notHim: true, clientRef: t.bodies[0].clientRef });
    expect(t.states.at(-1)).toBe('queued');
    t.r.cancel(); vi.unstubAllGlobals();
  });
  it('pressed while the first copy is on its way: a second copy follows it, marked', async () => {
    let first!: (r: Response) => void;
    const t = requester((n) => (n === 1 ? new Promise<Response>((r) => { first = r; }) : json(200, { ok: true, line: 'sentNoReply' })));
    const started = t.r.start();
    await vi.advanceTimersByTimeAsync(0);
    const off = t.r.notHim();
    first(json(200, { ok: true, ticketId: 't' }));
    await started; await off; await vi.advanceTimersByTimeAsync(0);
    expect(t.bodies.map((b) => b.notHim ?? false)).toEqual([false, true]);
    expect(t.states).not.toContain('sent'); // never "sent" with a way to the thread, in between
    expect(t.states.at(-1)).toBe('sentNoReply');
  });
});
