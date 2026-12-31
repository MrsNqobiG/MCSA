import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserStore, hold } from '../helpers/browser-store';
import { QUEUE, tagOf } from '../../src/lib/private-wipe.js';
/** L948: a kept request that has no yes behind it stays on the phone until he has answered, and his answer is written into it. */
let q: typeof import('../../src/lib/offline-queue.js');
beforeEach(async () => {
  vi.resetModules(); hold.before = () => undefined;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }); vi.stubGlobal('indexedDB', browserStore());
  q = await import('../../src/lib/offline-queue.js'); await q.keptByPath(); await q.forgetSignedIn();
});
afterEach(() => { vi.unstubAllGlobals(); });
const HELP = '/api/crisis/tickets', MAN = 'made_up_man';
type Body = Record<string, unknown>;
/** one flush: what was sent, and the answer to each */
const run = async (answer: (path: string, body: Body, last: boolean) => string) => { const went: [string, Body, boolean][] = []; const r = await q.flush(async (p, b, last) => { went.push([p, b, last]); return answer(p, b, last) as 'sent'; }, MAN); return { ...r, went }; };
const press = (ref: string, tappedAt = Date.now()) => q.enqueue(HELP, { clientRef: ref, consented: true, tappedAt }, MAN);

it('he is to be asked: it stays on the phone, and the rest still goes', async () => {
  await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN); await q.enqueue('/api/checkin', { moodId: 'm1' }, MAN);
  const a = await run((p, _b, last) => p !== HELP ? 'sent' : last ? 'ask' : 'after_consent');
  expect(a.went.map(([p, , last]) => [p, last])).toEqual([[HELP, false], ['/api/consent', false], [HELP, true], ['/api/checkin', false]]);
  expect([a.sent, a.left, a.asked], 'the one left waits only for him').toEqual([2, 1, 1]); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  await press('two'); const b = await run((_p, body) => body.clientRef === 'one' ? 'ask' : 'sent'); expect([b.went.length, b.sent, b.left, b.asked], 'asked about at once: the next one still goes').toEqual([2, 1, 1, 1]);
});
it('his answer is written into that copy, and only that one: closing the app now does not lose it', async () => {
  const at = Date.now() - 60_000; await press('one', at); await press('two', at); await q.enqueue('/api/checkin', { clientRef: 'one', moodId: 'm1' }, MAN);
  expect(await q.markKept('one', { askedNow: true, yesAt: Date.now() })).toBe(true); expect(await q.markKept('none', { notHim: true })).toBe(false);
  const by = Object.fromEntries((await run(() => 'sent')).went.filter(([p]) => p === HELP).map(([, b]) => [b.clientRef, b]));
  expect(by.one).toMatchObject({ askedNow: true, yesSeconds: 0, attemptedSeconds: 60, queuedBy: MAN, consented: true }); expect(by.one).not.toHaveProperty('yesAt'); expect(by.two).not.toHaveProperty('askedNow');
  expect(await q.markKept('one', {}), 'gone: never put back').toBe(false);
});
it('the answer for a later request leaves the earlier one alone, and one kept with no body does no harm', async () => {
  await q.enqueue('/api/checkin', { clientRef: 'two' }, MAN); await q.enqueue(HELP, undefined as never, MAN); await press('one'); await press('two'); expect(await q.markKept('two', { askedNow: true })).toBe(true);
  expect((await run(() => 'sent')).went.map(([, b]) => [b.clientRef, b.askedNow])).toEqual([[undefined, undefined], ['one', undefined], ['two', true], ['two', undefined]]);
});
it('it was sent or cleared while his answer was being written: it is not put back', async () => {
  await press('one'); let once = false;
  hold.before = (names, mode) => { if (once || mode !== 'readwrite' || !names.includes('items')) return; once = true; return q.removeWhere(() => true); };
  expect(await q.markKept('one', { notHim: true })).toBe(false); hold.before = () => undefined; expect(await q.keptByPath()).toEqual({});
});
it('when he said yes: seconds ago, or that nobody can say', () => {
  expect([q.saidAt(undefined), q.saidAt(Date.now() - 5000), q.saidAt(Date.now() + 3600_000)]).toEqual([{}, { yesSeconds: 5 }, { yesSeconds: -1 }]);
});

/** the raw rows, to damage one or to count them */
const store = async () => { const db = await new Promise<{ transaction: (s: string, m: string) => { objectStore: (n: string) => Record<string, (...a: unknown[]) => { onsuccess: () => void; result: unknown }> } }>((ok) => { const r = (indexedDB as unknown as { open: (n: string) => { onsuccess: () => void; result: never } }).open(QUEUE); r.onsuccess = () => ok(r.result); }); return (m: string, ...a: unknown[]) => new Promise<unknown>((ok) => { const r = db.transaction('items', 'readwrite').objectStore('items')[m](...a); r.onsuccess = () => ok(r.result); }); };
it('what cannot be opened is thrown away, never sent, and does not stop the rest; an answer still finds its own request', async () => {
  await press('one'); await press('two'); const rows = await store(), all = (await rows('getAll')) as { id: number; ct: Uint8Array }[]; await rows('put', { ...all[0], ct: new Uint8Array(40) });
  expect(await q.markKept('two', { notHim: true })).toBe(true);
  const a = await run(() => 'sent'); expect(a.went.map(([, b]) => [b.clientRef, b.notHim])).toEqual([['two', true]]); expect([a.sent, a.left, ((await rows('getAll')) as []).length]).toEqual([1, 0, 0]);
});
it('one that answers nothing, or is another man\'s: kept in order, or gone unsent', async () => {
  await press('one'); await press('two'); await q.enqueue('/api/checkin', { moodId: 'm1' }, MAN);
  const a = await run((_p, b) => b.clientRef === 'two' ? 'retry' : 'sent'); expect([a.went.length, a.sent, a.left]).toEqual([2, 1, 2]);
  const no = await q.flush(async () => { throw new Error('sent for nobody'); }, ''); expect(no).toEqual({ sent: 0, left: 2 });
  expect(await q.flush(async () => { throw new Error('sent under another name'); }, 'somebody_else')).toEqual({ sent: 0, asked: 0, left: 0 }); expect(await q.keptByPath()).toEqual({});
});
it('asked again after his choices: the second answer is final, no answer stops there, and one settled meanwhile is not sent twice', async () => {
  const three = async () => { await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN); await q.enqueue('/api/checkin', { moodId: 'm1' }, MAN); };
  const went = (a: Awaited<ReturnType<typeof run>>) => a.went.map(([p, , last]) => `${p.split('/')[2]}${last ? ' again' : ''}`);
  await three(); const a = await run((p, _b, last) => (p === HELP && !last ? 'after_consent' : 'sent')); expect([went(a), a.sent, a.left]).toEqual([['crisis', 'consent', 'crisis again', 'checkin'], 3, 0]);
  await three(); const b = await run((p, _b, last) => (p !== HELP ? 'sent' : last ? 'retry' : 'after_consent')); expect([went(b), b.sent, b.left]).toEqual([['crisis', 'consent', 'crisis again'], 1, 2]); await q.removeWhere(() => true);
  await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN); const c = await run((p, _b, last) => (p === HELP && !last ? 'after_consent' : 'sent')); expect([went(c), c.sent, c.left], 'nothing after his choices: asked at the end').toEqual([['crisis', 'consent', 'crisis again'], 2, 0]);
  await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN); const gone: string[] = [];
  const d = await q.flush(async (p) => { gone.push(p); if (p === HELP) return 'after_consent'; await q.removeWhere((x: string) => x === HELP); return 'sent'; }, MAN); expect([gone, d]).toEqual([[HELP, '/api/consent'], { sent: 1, asked: 0, left: 0 }]);
});
it('pressed while the phone only remembered him: it goes as his when he signs in, and is thrown away for anyone else', async () => {
  await q.rememberSignedIn(MAN); const hinted = () => q.enqueue(HELP, { clientRef: 'h', tappedAt: Date.now() }, '', { hinted: true });
  await hinted(); await hinted(); const a = await run(() => 'sent'); expect(a.went.map(([, b]) => b.queuedBy)).toEqual([MAN, MAN]);
  await hinted(); expect(await q.flush(async () => { throw new Error('another man'); }, 'somebody_else')).toEqual({ sent: 0, asked: 0, left: 0 });
});
it('pressed as he had just come in, before the phone knew him: his by the name in his cookie, and nobody else\'s', async () => {
  const just = async (who: string) => { vi.stubGlobal('document', { cookie: `mcsa_here=${await tagOf(who)}` }); await q.enqueue(HELP, { clientRef: 'j', tappedAt: Date.now() }, '', { hinted: true }); vi.stubGlobal('document', { cookie: '' }); };
  await just(MAN); const a = await run(() => 'sent'); expect(a.went.map(([, b]) => b.queuedBy)).toEqual([MAN]);
  await just('somebody_else'); const b = await run(() => 'sent'); expect([b.went.length, b.left]).toEqual([0, 0]);
});
it('a minute ahead of the clock is a clock that drifts; more is a clock that was changed', () => { const at = 1_800_000_000_000; vi.useFakeTimers({ now: at }); try { expect([60_000, 60_001].map((x) => q.secondsSince(at + x))).toEqual([0, undefined]); } finally { vi.useRealTimers(); } });

it('the store does not open, or never answers: said to the page, which sends what it holds; one that opens late is closed again', async () => {
  await press('one'); const real = indexedDB.open.bind(indexedDB), dead = vi.fn(async () => 'sent' as const);
  vi.stubGlobal('indexedDB', { databases: indexedDB.databases, open: () => { throw new Error('no'); } }); expect(await q.flush(dead, MAN)).toEqual({ sent: 0, left: 0, broken: true });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const close = vi.fn(); let r: { onsuccess?: () => void; result?: unknown } = {};
    vi.stubGlobal('indexedDB', { databases: async () => [{ name: 'mcsa-queue' }], open: () => (r = {}) }); let end: unknown; const going = q.flush(dead, MAN).then((x) => { end = x; });
    for (let i = 0; i < 40 && !r.onsuccess; i++) await new Promise((ok) => setImmediate(ok)); await vi.advanceTimersByTimeAsync(4999); expect(end).toBeUndefined(); await vi.advanceTimersByTimeAsync(1100); await going; expect(end).toEqual({ sent: 0, left: 0, broken: true });
    r.result = { objectStoreNames: { contains: () => true }, close }; r.onsuccess?.(); for (let i = 0; i < 5; i++) await new Promise((ok) => setImmediate(ok)); expect(close).toHaveBeenCalledOnce();
    await expect(Promise.all([q.inTime(new Promise(() => {})), vi.advanceTimersByTimeAsync(5000)])).rejects.toThrow('did not answer'); expect(await q.inTime(Promise.resolve(3))).toBe(3); expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
  vi.stubGlobal('indexedDB', { databases: async () => [{ name: 'mcsa-queue' }], open: real }); expect(dead).not.toHaveBeenCalled(); expect((await q.flush(dead, MAN)).sent).toBe(1);
});

describe('he turned Crisis features off after he pressed, and neither has reached MCSA', () => {
  const NO = { purpose: 'crisis_features', granted: false }, T = 1_800_000_000_000, first = async () => (await run((p) => (p === HELP ? 'ask' : 'sent'))).went[0];
  beforeEach(() => { vi.useFakeTimers({ now: T, toFake: ['Date'] }); }); afterEach(() => { vi.useRealTimers(); });
  it('the request goes first and says so, so he is asked: MCSA still has his older yes', async () => {
    await press('one'); vi.setSystemTime(T + 1000); await q.enqueue('/api/consent', NO, MAN); expect(await first()).toEqual([HELP, expect.objectContaining({ clientRef: 'one', saidNo: true }), false]);
  });
  it('asked again after his other choices: it still says so', async () => {
    await press('one'); await q.enqueue('/api/consent', NO, MAN); const a = await run((p, _b, last) => (p !== HELP ? 'sent' : last ? 'ask' : 'after_consent')); expect(a.went.filter(([p]) => p === HELP).map(([, b, last]) => [b.saidNo, last])).toEqual([[true, false], [true, true]]);
  });
  it('a no from before he pressed, still on the phone: the request says so too, unless he was asked and said yes, or said it is not him', async () => {
    for (const [marks, says] of [[{}, true], [{ askedNow: true }, false], [{ yesAt: T - 5000 }, false], [{ notHim: true }, false]] as const) {
      await q.enqueue('/api/consent', NO, MAN); await press('one', T); if (Object.keys(marks).length) await q.markKept('one', marks);
      expect('saidNo' in (await first())[1], JSON.stringify(marks)).toBe(says); await q.removeWhere(() => true);
    }
  });
  it('a line that hangs keeps his no back for seconds: it counts from when he moved the switch, so a yes he gave meanwhile stands, and MCSA is told how long ago the no was', async () => {
    await press('one', T + 5000); await q.markKept('one', { askedNow: true }); vi.setSystemTime(T + 12_000); await q.enqueue('/api/consent', { ...NO, tappedAt: T }, MAN); vi.setSystemTime(T + 20_000);
    const { went } = await run(() => 'sent'); expect(went[0][1]).not.toHaveProperty('saidNo'); expect(went[1][1]).toMatchObject({ granted: false, queuedSeconds: 20 }); expect(went[1][1]).not.toHaveProperty('tappedAt');
  });
  it('what each kept thing says of its times when it goes: never a raw time, and "not known" rather than a guess', () => {
    const at = { queuedAt: T - 60_000, owner: MAN }, help = (body: object, queuedAt = at.queuedAt) => q.bodyToSend({ ...at, queuedAt, path: HELP, body: { clientRef: 'r', ...body } }), base = { clientRef: 'r', queuedBy: MAN };
    expect(help({})).toEqual({ ...base, attemptedSeconds: 60 }); expect(help({ tappedAt: T - 90_000, yesAt: T - 3000, pressedAt: T - 2000 })).toEqual({ ...base, attemptedSeconds: 90, yesSeconds: 3, pressedSeconds: 2 });
    expect(help({ notHim: true, answeredAt: T - 4000 })).toEqual({ ...base, notHim: true, attemptedSeconds: 60, answeredSeconds: 4 }); const ahead = T + 86_400_000;
    expect(help({ tappedAt: ahead, yesAt: ahead, pressedAt: ahead, answeredAt: ahead })).toEqual({ ...base, ageUnknown: true, yesSeconds: -1, pressedSeconds: -1, answeredSeconds: -1 });
    const mood = (tappedAt?: number, queuedAt = at.queuedAt) => q.bodyToSend({ ...at, queuedAt, path: '/api/checkin', body: { clientRef: 'r', ...(tappedAt ? { tappedAt } : {}) } });
    expect([mood(), mood(T - 72_000), mood(undefined, ahead)]).toEqual([{ ...base, queuedSeconds: 60 }, { ...base, queuedSeconds: 72 }, { ...base, ageUnknown: true }]); expect(q.bodyToSend({ ...at, path: HELP } as never)).toEqual({ queuedBy: MAN, attemptedSeconds: 60 });
  });
  it('the page itself: a no stands against an older press and an older yes, never against a newer one; where the clock was put back a yes he was asked for counts, a press does not', () => {
    const no = { at: T - 5000, ahead: false }; vi.setSystemTime(T);
    expect([q.noStands({ at: 0, ahead: false }, undefined, false), q.noStands(no, T - 6000, false), q.noStands(no, T - 6000, true), q.noStands(no, undefined, false), q.noStands(no, undefined, true), q.noStands(no, T - 5000, false), q.noStands(no, T, true)]).toEqual([false, true, true, true, true, false, false]);
    expect([q.noStands({ ...no, ahead: true }, T - 6000, true), q.noStands({ ...no, ahead: true }, T - 6000, false)], 'found after the clock was put back').toEqual([false, true]);
    vi.setSystemTime(T - 3_600_000); expect([q.noStands(no, T - 3_600_000, true), q.noStands(no, T - 3_600_000, false)], 'put back while the page is open').toEqual([false, true]);
  });
  it('the app is opened again: it finds that no, whose it is and when; never from ahead of the clock; none, a yes, or no queue: nothing', async () => {
    expect(await q.keptNo()).toBeNull(); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true, clientRef: 'y' }, MAN); await q.enqueue('/api/consent', { purpose: 'daily_checkin', granted: false, clientRef: 'd' }, MAN); await press('p'); await q.enqueue('/api/checkin', { ...NO, clientRef: 'o' }, MAN); expect(await q.keptNo()).toBeNull();
    await q.enqueue('/api/consent', { ...NO, clientRef: 'n' }, MAN); vi.setSystemTime(T + 9000); expect(await q.keptNo()).toEqual({ owner: MAN.toLowerCase(), ref: 'n', at: T, ahead: false });
    await q.enqueue('/api/consent', { ...NO, granted: true, clientRef: 'y2' }, MAN); expect(await q.keptNo(), 'turned on again since').toBeNull();
    await q.removeWhere(() => true); await q.enqueue('/api/consent', { ...NO, clientRef: 'n', tappedAt: T - 700 }, MAN); expect((await q.keptNo())?.at).toBe(T - 700); vi.setSystemTime(T - 86_400_000); expect(await q.keptNo()).toMatchObject({ at: T - 86_400_000, ahead: true });
  });
  it('what he moved or asked after that no leaves it standing; the store on the phone breaks meanwhile: none, and the page still opens', async () => {
    await q.enqueue('/api/consent', { ...NO, clientRef: 'n' }, MAN); await q.enqueue('/api/consent', { purpose: 'daily_checkin', granted: true, clientRef: 'd' }, MAN); await press('p'); await q.enqueue('/api/checkin', { ...NO, granted: true, clientRef: 'c' }, MAN); await q.enqueue('/api/checkin', undefined as never, MAN); await q.enqueue('/api/consent', undefined as never, MAN);
    expect(await q.keptNo()).toMatchObject({ ref: 'n', owner: MAN });
    hold.before = () => { throw new Error('the store broke'); }; expect(await q.keptNo()).toBeNull(); hold.before = () => undefined;
  });
  it('a yes, or a no to something else: not about this request', async () => {
    await press('one'); await q.enqueue('/api/consent', { ...NO, granted: true }, MAN); await q.enqueue('/api/consent', { ...NO, purpose: 'daily_checkin' }, MAN);
    const it = (await run((p) => (p === HELP ? 'ask' : 'sent'))).went.find(([p]) => p === HELP)!; expect(it[1]).not.toHaveProperty('saidNo');
  });
  it('he said yes to this request after that no: it counts; one from before it does not; and where the clock was put back we take the yes', async () => {
    for (const [yes, now, says] of [[2000, 3000, false], [1000, 3000, false], [500, 3000, true], [500, -86_400_000, false]] as const) {
      await press('one', T); vi.setSystemTime(T + 1000); await q.enqueue('/api/consent', NO, MAN); await q.markKept('one', { askedNow: true, yesAt: T + yes }); vi.setSystemTime(T + now);
      expect((await first())[1].saidNo ?? false, `${yes} ${now}`).toBe(says); await q.removeWhere(() => true); vi.setSystemTime(T);
    }
  });
});
