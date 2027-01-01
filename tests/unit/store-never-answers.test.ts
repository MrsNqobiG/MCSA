import { QUEUE } from '../../src/lib/private-wipe.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserStore, connections, hold, NEVER } from '../helpers/browser-store';

/** L949 (eleventh gate): the phone's own store may open late, fail, or never answer. Nothing waits for it for ever, and nothing that was given up lands later. */
let owed: string | null = null, stuck = false, store: ReturnType<typeof browserStore>;
let q: typeof import('../../src/lib/offline-queue.js');
const HELP = '/api/crisis/tickets', MAN = 'made_up_man';
beforeEach(async () => {
  vi.resetModules(); hold.before = () => undefined; hold.step = () => undefined;
  owed = null; vi.stubGlobal('localStorage', { getItem: (k: string) => (k.endsWith(QUEUE) && k.includes('left') ? owed : null), setItem: () => {}, removeItem: () => {} }); store = browserStore(); vi.stubGlobal('indexedDB', store);
  q = await import('../../src/lib/offline-queue.js'); await q.keptByPath(); await q.forgetSignedIn();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); hold.step = () => undefined; });
const press = (ref: string) => q.enqueue(HELP, { clientRef: ref, consented: true, tappedAt: Date.now() }, MAN);
/** the clock goes on by `ms`, in small steps, and the store has its turn in between */
const pass = async (ms: number) => { for (let gone = 0; gone < ms; gone += 250) { await vi.advanceTimersByTimeAsync(Math.min(250, ms - gone)); await turns(); } };
const turns = async () => { for (let i = 0; i < 12; i++) await new Promise((ok) => setImmediate(ok)); };
const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
/** what has become of it, without waiting for it */
const watch = (p: Promise<unknown>) => { const w = { is: 'waiting' as unknown }; p.then((v) => { w.is = v; }, (e: Error) => { w.is = e.message; }); return w; };
const deaf = (what: string, answer: Promise<unknown> = NEVER) => { stuck = false; hold.step = (w) => { if (w !== what) return undefined; stuck = true; return answer; }; };
const fails = (why: string) => { const p = Promise.reject(new Error(why)); p.catch(() => {}); return p; };
/** until the store has been asked for that step: sealing a copy takes as long as it takes */
const asked = async () => { for (let i = 0; i < 5000 && !stuck; i++) await new Promise((ok) => setImmediate(ok)); expect(stuck).toBe(true); };

describe('one step, and its limit', () => {
  it('5 seconds, however far the clock jumps meanwhile', async () => {
    clock(); const late = vi.fn(), w = watch(q.inTime(NEVER, late));
    vi.setSystemTime(Date.now() + 3600_000); await vi.advanceTimersByTimeAsync(250); expect([w.is, vi.getTimerCount(), late.mock.calls.length]).toEqual(['waiting', 1, 0]);
    await vi.advanceTimersByTimeAsync(4749); expect(w.is).toBe('waiting'); await vi.advanceTimersByTimeAsync(1); expect([w.is, late.mock.calls.length, vi.getTimerCount()]).toEqual(['the store did not answer', 1, 0]);
  });
  it('answered in time, well or badly: that is the answer, and no timer is left behind', async () => {
    clock(); const late = vi.fn(); expect(await q.inTime(Promise.resolve(7), late)).toBe(7); await expect(q.inTime(Promise.reject(new Error('full')), late)).rejects.toThrow('full'); expect([vi.getTimerCount(), late.mock.calls.length]).toEqual([0, 0]);
  });
  it('a limit of its own; undoing what is over already does no harm', async () => {
    clock(); const w = watch(q.inTime(NEVER, () => { throw new Error('over'); }, 1000)); await vi.advanceTimersByTimeAsync(999); expect(w.is).toBe('waiting'); await vi.advanceTimersByTimeAsync(1); expect(w.is).toBe('the store did not answer');
    expect(watch(q.inTime(NEVER, undefined, 250)).is).toBe('waiting'); await vi.advanceTimersByTimeAsync(250); expect(vi.getTimerCount()).toBe(0);
  });
  it('every timer it sets is a quarter of a second, twenty of them: never one of five seconds that is overdue when the phone wakes', async () => {
    clock(); const timers = vi.spyOn(globalThis, 'setTimeout'), w = watch(q.inTime(NEVER)); await vi.advanceTimersByTimeAsync(5000); expect(w.is).toBe('the store did not answer');
    expect(timers.mock.calls.map((c) => c[1])).toEqual(Array(20).fill(250)); timers.mockRestore();
  });
});
describe('the phone is full: it takes the request and does not keep it', () => {
  const full = () => fails('QuotaExceededError');
  it('a request for a person is never called kept, and the next one is', async () => {
    deaf('commit', full()); await expect(press('one')).rejects.toThrow('QuotaExceededError'); hold.step = () => undefined; expect(await q.keptByPath()).toEqual({});
    await press('two'); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('nor is it while the phone has not said so: five seconds, and then it is taken out again', async () => {
    await press('one'); deaf('commit'); clock(); const w = watch(press('two')); await asked(); await pass(4500); expect(w.is).toBe('waiting'); await pass(750); expect(w.is).toBe('the store did not answer');
    hold.step = () => undefined; await turns(); vi.useRealTimers(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('his answer is not called written, and the copy is as it was', async () => {
    await press('one'); deaf('commit', full()); await expect(q.markKept('one', { notHim: true })).rejects.toThrow('QuotaExceededError'); hold.step = () => undefined;
    const went: unknown[] = []; await q.flush(async (_p, b) => { went.push(b.notHim); return 'sent'; }, MAN); expect(went).toEqual([undefined]);
  });
  it('a copy is not called deleted while it is still there', async () => {
    await press('one'); deaf('commit', full()); await expect(q.removeWhere(() => true)).rejects.toThrow('QuotaExceededError'); hold.step = () => undefined; expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('one that was sent and could not be taken off the phone: the round says that the store is broken', async () => {
    await press('one'); deaf('commit', full()); expect(await q.flush(async () => 'sent', MAN)).toEqual({ sent: 1, asked: 0, left: 0, broken: true });
  });
  it('the note that he was signed in here is not called written, nor called forgotten', async () => {
    await press('one'); deaf('commit', full()); await expect(q.rememberSignedIn(MAN)).rejects.toThrow('QuotaExceededError'); hold.step = () => undefined; await q.rememberSignedIn(MAN); expect(await q.signedInHint()).toBe(true);
    deaf('commit', full()); await expect(q.forgetSignedIn()).rejects.toThrow('QuotaExceededError'); hold.step = () => undefined; expect(await q.signedInHint()).toBe(true);
  });
});
describe('a round of the queue', () => {
  it.each(['open', 'getAll'])('"%s" never answers: after 5 seconds, and not before, it says that the store is broken; the connection is not left open', async (what) => {
    await press('one'); deaf(what); clock(); const send = vi.fn(), w = watch(q.flush(send, MAN)); await pass(4750); expect(w.is).toBe('waiting'); await pass(500);
    expect(w.is).toMatchObject({ sent: 0, left: 0, broken: true }); expect([send.mock.calls.length, connections.open]).toEqual([0, 0]);
  });
  it('the store opens after all, too late: that connection is closed again', async () => {
    await press('one'); let open = () => {}; const later = new Promise<void>((ok) => { open = ok; }); deaf('open', later);
    clock(); const w = watch(q.flush(vi.fn(), MAN)); await pass(5250); expect(w.is).toMatchObject({ broken: true }); open(); await turns(); expect(connections.open).toBe(0);
  });
  it('a copy that can\'t be taken off the phone never holds back what waits behind it, and only the first delete is waited for: what went is counted, and nobody says that nothing is left', async () => {
    await press('one'); await press('two'); deaf('delete'); clock(); const send = vi.fn(async () => 'sent' as const), w = watch(q.flush(send, MAN)); await asked(); await pass(5250);
    expect(w.is).toEqual({ sent: 2, asked: 0, left: 0, broken: true }); expect(send).toHaveBeenCalledTimes(2);
  });
  it('the one he said no to is still there, because the phone could not delete it: the next request goes, and so does one that is asked about a second time', async () => {
    await press('one'); await press('two'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN); let n = 0; hold.step = (w) => (w === 'delete' && !n++ ? fails('broken') : undefined); const went: unknown[] = [];
    const r = await q.flush(async (p, b, last) => { if (b.clientRef === 'one') return 'drop'; if (p === HELP && !last) return 'after_consent'; went.push(b.clientRef ?? p); return 'sent'; }, MAN); expect(r).toEqual({ sent: 2, asked: 0, left: 0, broken: true }); expect(went).toEqual(['/api/consent', 'two']); hold.step = () => undefined; await turns(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('the one he said no to can not be deleted, and the next one could not be sent: that one is still to go and is counted, and the store is called broken all the same', async () => {
    await press('one'); await press('two'); let n = 0; hold.step = (w) => (w === 'delete' && !n++ ? fails('broken') : undefined);
    expect(await q.flush(async (_p, b) => (b.clientRef === 'one' ? 'drop' : 'retry'), MAN)).toEqual({ sent: 0, asked: 0, left: 1, broken: true }); hold.step = () => undefined; await turns();
  });
  it('he said no to it: it goes off the phone and is not counted as sent; the rest goes on', async () => {
    await press('one'); await press('two'); const r = await q.flush(async (_p, b) => (b.clientRef === 'one' ? 'drop' : 'sent'), MAN); expect(r).toEqual({ sent: 1, asked: 0, dropped: 1, left: 0 }); expect(await q.keptByPath()).toEqual({});
  });
  it('and also when it is asked about a second time, after the consent he gave', async () => {
    await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN);
    const r = await q.flush(async (p, _b, last) => (p !== HELP ? 'sent' : last ? 'drop' : 'after_consent'), MAN); expect(r).toEqual({ sent: 1, asked: 0, dropped: 1, left: 0 });
  });
});
describe('keeping, marking and deleting', () => {
  it('a copy that is given up is not written later: whoever asked was told that there is none', async () => {
    await press('one'); let go = () => {}; const later = new Promise<void>((ok) => { go = ok; }); deaf('add', later);
    clock(); const w = watch(press('two')); await asked(); await pass(5250); expect(w.is).toBe('the store did not answer'); go(); hold.step = () => undefined; await turns(); vi.useRealTimers(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('his answer that could not be written in time is not in the copy later either', async () => {
    await press('one'); let go = () => {}; const later = new Promise<void>((ok) => { go = ok; }); deaf('put', later);
    clock(); const w = watch(q.markKept('one', { notHim: true })); await asked(); await pass(5250); expect(w.is).toBe('the store did not answer'); go(); hold.step = () => undefined; await turns(); vi.useRealTimers();
    const went: unknown[] = []; await q.flush(async (_p, b) => { went.push(b.notHim); return 'sent'; }, MAN); expect(went).toEqual([undefined]);
  });
  it('deleting says how many went, that the store did not open, or fails: never a silent nothing', async () => {
    const all = () => q.removeWhere((p, b) => p === HELP && b.clientRef !== 'three'); await press('one'); await press('two'); await press('three'); expect(await all()).toBe(2); expect(await all()).toBe(0);
    deaf('open'); clock(); const w = watch(all()); await pass(5250); expect(w.is).toBe(-1);
    deaf('getAll'); const v = watch(all()); await asked(); await pass(5250); expect(v.is).toBe('the store did not answer');
  });
  it('the list of stores never comes: what is kept is "not known", never "nothing"', async () => {
    await press('one'); deaf('databases'); clock(); const w = watch(q.keptByPath()), v = watch(q.keptHelpAges()); await pass(5250); expect([w.is, v.is]).toEqual(['the store did not answer', 'the store did not answer']);
    hold.step = () => undefined; vi.useRealTimers(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
});
describe('a store that is not whole, or fails (F163, F276)', () => {
  const none = () => store.seen(QUEUE);
  it.each([[[]], [['items']], [['keys']]])('with only the tables %j: reading takes it for empty and changes nothing; keeping mends it in the next version', async (tables) => {
    store.left(QUEUE, tables); expect(await q.keptByPath()).toEqual({}); expect(none()).toEqual({ version: 1, tables });
    await press('one'); expect(none()).toEqual({ version: 2, tables: ['items', 'keys'] }); expect(await q.keptByPath()).toEqual({ [HELP]: 1 }); expect(connections.open).toBe(0);
  });
  it('it can\'t be mended, or not in a second: whoever asked hears that at once, and no connection is left', async () => {
    store.left(QUEUE, []); deaf('mend', fails('no room')); await expect(press('one')).rejects.toThrow('no room'); expect(connections.open).toBe(0);
    let go = () => {}; deaf('mend', new Promise<void>((ok) => { go = ok; })); clock(); const w = watch(press('one')); await asked(); await pass(750); expect(w.is).toBe('waiting'); await pass(500); expect(w.is).toBe('the store did not answer');
    go(); await turns(); expect(connections.open).toBe(0);
  });
  it('where the browser can\'t say which stores there are, looking makes none', async () => {
    store = browserStore(); vi.stubGlobal('indexedDB', store); deaf('databases', fails('not allowed')); await q.keptByPath().catch(() => {}); await q.signedInHint(); expect(none()).toBeUndefined(); expect(connections.open).toBe(0);
  });
  it('a store that opens too late for whoever only looked is closed again', async () => {
    await press('one'); let go = () => {}; deaf('open', new Promise<void>((ok) => { go = ok; })); clock(); const w = watch(q.keptByPath()); await pass(5250); expect(w.is).toBe('the store did not answer'); go(); await turns(); expect(connections.open).toBe(0);
  });
  it.each(['open', 'getAll'])('"%s" fails: that is told at once, not after five seconds, and never as "nothing is kept"', async (what) => {
    await press('one'); deaf(what, fails('broken')); await expect(q.keptByPath()).rejects.toThrow('broken');
  });
  it('emptied by another tab (a log-out) while his request was being written: it is not put into the emptied store', async () => {
    await press('one'); let once = true; hold.before = (_n, mode) => { if (mode !== 'readwrite' || !once) return undefined; once = false; store.write(QUEUE, 'keys', 'emptied', 'another tab'); return Promise.resolve(); };
    await expect(press('two')).rejects.toThrow('emptied meanwhile'); hold.before = () => undefined; expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('what a log-out left here could not be cleared: nothing is read from it or kept in it', async () => {
    await press('one'); owed = 'a log-out'; const steps: string[] = []; hold.step = (w) => { steps.push(w); return undefined; };
    await expect(press('two')).rejects.toThrow('could not clear'); await expect(q.keptByPath()).rejects.toThrow('could not clear'); expect(steps.filter((s) => s !== 'databases')).toEqual([]);
  });
  it('the browser says that there is no such store: it is not even opened', async () => {
    store = browserStore(); vi.stubGlobal('indexedDB', store); const steps: string[] = []; hold.step = (w) => { steps.push(w); return undefined; }; expect(await q.keptByPath()).toEqual({}); expect(steps).not.toContain('open');
  });
  it('a store that was emptied before can be used again; one emptied while its first key is made gets no key, and nothing of his', async () => {
    store.left(QUEUE, ['items', 'keys']); store.write(QUEUE, 'keys', 'emptied', 'an earlier log-out'); await press('one'); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
    store.left(QUEUE, ['items', 'keys']); const real = crypto.subtle.generateKey.bind(crypto.subtle);
    const made = vi.spyOn(crypto.subtle, 'generateKey').mockImplementationOnce((async (...a: Parameters<typeof real>) => { store.write(QUEUE, 'keys', 'emptied', 'a log-out now'); return real(...a); }) as never);
    await expect(press('two')).rejects.toThrow(); made.mockRestore(); expect(store.rows(QUEUE)).toEqual({ items: [], keys: ['emptied'] });
  });
  it('two at once on a phone with no key yet: the first key wins, and both can be read; no key can be taken out of the browser', async () => {
    const made = vi.spyOn(crypto.subtle, 'generateKey'); await Promise.all([press('one'), press('two')]);
    const went: unknown[] = []; await q.flush(async (_p, b) => { went.push(b.clientRef); return 'sent'; }, MAN); expect(went.sort()).toEqual(['one', 'two']);
    expect(made.mock.calls.length).toBeGreaterThan(1); expect(made.mock.calls.map((c) => c[1])).toEqual(made.mock.calls.map(() => false)); made.mockRestore();
  });
});
describe('whose it is, and in what order (L309, F310, L315)', () => {
  /** a copy as an older or another version of the app could have left it, sealed with this phone's key */
  const left = async (msg: object, id: number) => { const iv = crypto.getRandomValues(new Uint8Array(12)); store.write(QUEUE, 'items', id, { id, iv, ct: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, store.value(QUEUE, 'keys', 'k') as CryptoKey, new TextEncoder().encode(JSON.stringify(msg)))) }); };
  const round = async (man: string) => { const went: unknown[] = []; const r = await q.flush(async (p, b) => { went.push(b.clientRef ?? p); return 'sent'; }, man); return [went, r.left]; };
  it('kept with no signal, under the last man\'s hint: it goes as his; another man\'s sign-in deletes it and sends nothing; with nobody signed in it stays, and is counted', async () => {
    const hinted = () => q.enqueue(HELP, { clientRef: 'dark', consented: true, tappedAt: Date.now() }, '', { hinted: true });
    await expect(hinted()).rejects.toThrow('without an owner'); await q.rememberSignedIn(MAN); await hinted(); expect(await round('')).toEqual([[], 1]); expect(await round(MAN)).toEqual([['dark'], 0]);
    await hinted(); expect(await round('another_man')).toEqual([[], 0]);
  });
  it('only a help request with no name on it is matched by a hint: never one that names another man, nor a check-in; and nothing that this app does not send', async () => {
    await q.rememberSignedIn(MAN); const { tag } = store.value(QUEUE, 'keys', 'hint') as { tag: string }; const { tagOf } = await import('../../src/lib/private-wipe.js'); const man = await tagOf(MAN);
    await press('his'); for (const [i, by] of [{ ownerTag: tag }, { ownerMan: man }].entries()) {
      await left({ path: HELP, body: { clientRef: `named ${i}` }, owner: 'another_man', ...by, queuedAt: 1 }, 10 + i); await left({ path: '/api/checkin', body: { clientRef: `check-in ${i}` }, ...by, queuedAt: 1 }, 20 + i); await left({ path: HELP, body: { clientRef: `ok ${i}` }, ...by, queuedAt: 1 }, 30 + i);
    }
    await left({ path: '/api/posts', body: { clientRef: 'not for the queue' }, owner: MAN, queuedAt: 1 }, 40); await left({ path: HELP, body: { clientRef: 'nobody\'s' }, queuedAt: 1 }, 41);
    expect(await round(MAN)).toEqual([['his', 'ok 0', 'ok 1'], 0]);
  });
  it('two requests, a consent and a check-in: the one that needed the consent is asked again after it, before the check-in, and that answer is final', async () => {
    for (const ref of ['a', 'b']) await press(ref); await q.enqueue('/api/checkin', { value: 'synthetic' }, MAN); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN);
    const asks = async (again: 'sent' | 'retry') => { const went: unknown[] = []; const r = await q.flush(async (p, b, last) => { went.push([b.clientRef ?? p, last]); return b.clientRef === 'a' ? (last ? again : 'after_consent') : 'sent'; }, MAN); return [went, r]; };
    expect(await asks('retry')).toEqual([[['a', false], ['b', false], ['/api/consent', false], ['a', true]], { sent: 2, asked: 0, left: 2 }]);
    expect(await asks('sent')).toEqual([[['a', false], ['a', true], ['/api/checkin', false]], { sent: 2, asked: 0, left: 0 }]);
  });
});
describe('what a kept request says of an answer that was no yes of his', () => {
  it('how long ago, or that nobody can say; the time itself never goes', () => {
    const now = Date.now(), body = (answeredAt?: unknown) => q.bodyToSend({ path: HELP, queuedAt: now, owner: MAN, body: { tappedAt: now - 60_000, ...(answeredAt === undefined ? {} : { answeredAt }) } });
    expect([body(now - 5000).answeredSeconds, body(now + 3600_000).answeredSeconds, 'answeredSeconds' in body(), 'answeredAt' in body(now)]).toEqual([5, -1, false, false]);
  });
});
