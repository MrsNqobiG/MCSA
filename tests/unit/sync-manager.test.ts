import { describe, it, expect } from 'vitest';
import { createSyncManager, type SyncItem } from '../../src/lib/sync-manager.js';

/**
 * O4 loop 1 (operator, 21 Nov: one sync manager over every queued item). The pure state machine, before any wiring:
 * clock, timers and the network are injected, so every transition is tested without IndexedDB or fetch.
 *  - states: waiting → sending → sent | failed (a definite refusal) | waiting (try again);
 *  - order: help requests first, then consent moves, then check-ins (the canonical order, offline-queue.js PRIORITY);
 *  - a consent move that is waiting holds the check-ins (a check-in is refused without the consent), never a help request;
 *  - retries follow a BOUNDED schedule, then stop until the app opens or the browser says it is online (no loop, §9);
 *  - cancelAll (log-out, wipe) stops every timer.
 */
type Answer = 'sent' | 'retry' | 'refused' | 'gone';
function rig(answers: Record<string, Answer[]> = {}) {
  let t = 0;
  const timers: { at: number; fn: () => void; dead: boolean }[] = [];
  const calls: string[] = [];
  const m = createSyncManager({
    send: async (item: SyncItem) => { calls.push(item.key); const q = answers[item.key] ?? []; return q.length ? (q.shift() as Answer) : 'sent'; },
    now: () => t,
    schedule: (fn, ms) => { const x = { at: t + ms, fn, dead: false }; timers.push(x); return () => { x.dead = true; }; },
    backoffMs: [1000, 5000, 30000]
  });
  /** Move the clock and run every timer that is due, in order. */
  const advance = async (ms: number) => {
    t += ms;
    for (const x of [...timers].sort((a, b) => a.at - b.at)) if (!x.dead && x.at <= t) { x.dead = true; x.fn(); await m.idle(); }
  };
  return { m, calls, advance, pending: () => timers.filter((x) => !x.dead).length };
}
const item = (key: string, path: string): SyncItem => ({ key, path });
const CRISIS = '/api/crisis/tickets', CONSENT = '/api/consent', CHECKIN = '/api/checkin';

describe('sync manager — the state machine', () => {
  it('L942: one that nobody has tried yet has no timer of its own', () => { const { m, pending } = rig(); m.add(item('c1', CHECKIN)); expect(pending()).toBe(0); });
  it('L942: one kind is forgotten (he took his yes back): no more tries of it, never "sent", and the others stay', async () => {
    const { m, calls, advance, pending } = rig({ k1: ['retry'] }); let heard = 0; m.subscribe(() => { heard++; });
    m.add(item('c1', CHECKIN), true); m.add(item('k1', CONSENT), true); m.add(item('c2', CHECKIN)); heard = 0; m.forget(CHECKIN);
    expect([m.states(), pending(), heard]).toEqual([{ k1: 'waiting' }, 1, 1]); await advance(1000); expect(calls).toEqual(['k1']);
  });
  it('L942: forgotten while it is being sent: what comes back is not said of it', async () => {
    const { m } = rig(); m.add(item('c1', CHECKIN)); const run = m.drain(); m.forget(CHECKIN); await run; expect(m.states()).toEqual({});
  });
  it('L942: one that our server has just answered for is tried again by itself, on the schedule; any other waits for signal', async () => {
    const { m, calls, advance, pending } = rig({ c1: ['retry', 'retry'] });
    m.add(item('c1', CHECKIN), true); m.add(item('c1', CHECKIN), true); expect([m.states(), pending(), calls]).toEqual([{ c1: 'waiting' }, 1, []]);
    await advance(999); expect(calls).toEqual([]);
    await advance(1); expect(calls).toEqual(['c1']);
    await advance(4999); expect(calls).toHaveLength(1); await advance(1); expect(calls).toHaveLength(2);
    await advance(30000); expect([calls.length, m.states(), pending()]).toEqual([3, { c1: 'sent' }, 0]);
    m.add(item('c2', CHECKIN)); expect(pending()).toBe(0);
    m.add(item('c3', CHECKIN), true); m.cancelAll(); expect(pending(), 'log-out stops it').toBe(0);
  });
  it('of one kind, the first asked goes first', async () => {
    const { m, calls } = rig({}); for (const k of ['a', 'b', 'c']) m.add(item(k, CHECKIN)); await m.drain(); expect(calls).toEqual(['a', 'b', 'c']);
  });
  it('sends in the canonical order: help, then consent, then check-in; each ends "sent"', async () => {
    const { m, calls } = rig();
    m.add(item('c1', CHECKIN)); m.add(item('k1', CONSENT)); m.add(item('h1', CRISIS));
    await m.drain();
    expect(calls).toEqual(['h1', 'k1', 'c1']);
    expect(m.states()).toEqual({ h1: 'sent', k1: 'sent', c1: 'sent' });
  });

  it('a definite refusal is "failed", and is never sent again', async () => {
    const { m, calls, advance } = rig({ h1: ['refused'] });
    m.add(item('h1', CRISIS));
    await m.drain();
    await advance(60_000);
    await m.drain();
    expect(m.states().h1).toBe('failed');
    expect(calls).toEqual(['h1']);
  });

  it('"try again" waits on a bounded schedule, then stops until the app opens or comes online', async () => {
    const { m, calls, advance, pending } = rig({ h1: ['retry', 'retry', 'retry', 'retry', 'sent'] });
    m.add(item('h1', CRISIS));
    await m.drain();
    expect(m.states().h1).toBe('waiting');
    await advance(1000); await advance(5000); await advance(30000); // the whole schedule
    expect(calls).toEqual(['h1', 'h1', 'h1', 'h1']);
    expect(pending(), 'no timer left: never a loop').toBe(0);
    await advance(600_000);
    expect(calls).toHaveLength(4);
    await m.drain(); // the app opens, or the browser says online
    expect(m.states().h1).toBe('sent');
  });

  it('shows "sending" while a send is in flight', async () => {
    let release!: (a: Answer) => void;
    const m = createSyncManager({ send: () => new Promise<Answer>((r) => { release = r; }), now: () => 0, schedule: () => () => {}, backoffMs: [1000] });
    m.add(item('h1', CRISIS));
    const d = m.drain();
    await Promise.resolve();
    expect(m.states().h1).toBe('sending');
    release('sent');
    await d;
    expect(m.states().h1).toBe('sent');
  });

  it('a waiting consent move holds the check-ins, never a help request', async () => {
    const { m, calls } = rig({ k1: ['retry'] });
    m.add(item('c1', CHECKIN)); m.add(item('k1', CONSENT)); m.add(item('h1', CRISIS));
    await m.drain();
    expect(calls).toEqual(['h1', 'k1']); // the check-in is not sent before its consent
    expect(m.states()).toEqual({ h1: 'sent', k1: 'waiting', c1: 'waiting' });
  });

  it('a help request that must try again does not hold consent moves or check-ins', async () => {
    const { m, calls } = rig({ h1: ['retry'] });
    m.add(item('h1', CRISIS)); m.add(item('k1', CONSENT)); m.add(item('c1', CHECKIN));
    await m.drain();
    expect(calls).toEqual(['h1', 'k1', 'c1']);
    expect(m.states()).toEqual({ h1: 'waiting', k1: 'sent', c1: 'sent' });
  });

  it('one drain at a time: two triggers together send each item once', async () => {
    const { m, calls } = rig();
    m.add(item('h1', CRISIS)); m.add(item('k1', CONSENT));
    await Promise.all([m.drain(), m.drain()]);
    expect(calls).toEqual(['h1', 'k1']);
  });

  it('cancelAll stops every timer and forgets every item (log-out, wipe)', async () => {
    const { m, calls, advance, pending } = rig({ h1: ['retry', 'sent'] });
    m.add(item('h1', CRISIS));
    await m.drain();
    expect(pending()).toBe(1);
    m.cancelAll();
    expect(pending()).toBe(0);
    await advance(60_000);
    expect(calls).toEqual(['h1']);
    expect(m.states()).toEqual({});
  });

  it('clearSettled forgets sent and failed items, never one still waiting', async () => {
    const { m } = rig({ k1: ['retry'], c1: ['refused'] });
    m.add(item('h1', CRISIS)); m.add(item('k1', CONSENT)); m.add(item('c2', CHECKIN));
    await m.drain();
    m.clearSettled();
    expect(m.states()).toEqual({ k1: 'waiting', c2: 'waiting' });
  });

  it('tells the page every change (for the honest line under each action)', async () => {
    const seen: string[] = [];
    const { m } = rig({ h1: ['retry', 'sent'] });
    m.subscribe((s) => seen.push(s.h1 ?? '-'));
    m.add(item('h1', CRISIS));
    await m.drain();
    expect(seen).toEqual(['waiting', 'sending', 'waiting']);
  });
  it('L942: off the phone, and not sent by this page: no more tries, and no word about it, "sent" least of all', async () => {
    const { m, calls, advance, pending } = rig({ c: ['retry', 'gone'] }), said: string[] = []; m.subscribe((s) => said.push(...Object.values(s)));
    m.add({ key: 'c', path: '/api/checkin' }); await m.drain(); await advance(1000); await advance(60_000);
    expect([calls, m.states(), pending(), said.includes('sent')]).toEqual([['c', 'c'], {}, 0, false]);
  });
  it('L942: taken off the phone while it is being sent: no try is planned for it, whatever the answer; a second call joins the round that runs', async () => {
    let answer = (_: string) => {}; const timers: unknown[] = [], m = createSyncManager({ send: () => new Promise((ok) => { answer = ok as never; }), now: () => 0, schedule: (fn) => { timers.push(fn); return () => {}; }, backoffMs: [1000] });
    m.add({ key: 'c', path: '/api/checkin' }); const one = m.drain(); expect(m.drain()).toBe(one); m.forget('/api/checkin'); answer('retry'); await one; expect([timers.length, m.states()]).toEqual([0, {}]);
  });
});
