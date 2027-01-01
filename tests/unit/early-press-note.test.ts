import { QUEUE, SPARE, tagOf } from '../../src/lib/private-wipe.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserStore, connections, hold } from '../helpers/browser-store';

/** F63, L826: "I'm not safe" pressed before the app was running leaves a note on the phone. Who is asked about it, once, and what becomes of the note. */
const MAN = 'made_up_man', OTHER = 'another_made_up_man', MIN = 60_000;
let q: typeof import('../../src/lib/offline-queue.js'), store: ReturnType<typeof browserStore> & { deleteDatabase?: unknown }, wiped: string[], cookie = '';
beforeEach(async () => {
  vi.resetModules(); hold.before = () => undefined; hold.step = () => undefined; cookie = ''; wiped = [];
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  vi.stubGlobal('document', { get cookie() { return cookie; }, set cookie(_v: string) { cookie = ''; } });
  store = browserStore(); store.deleteDatabase = (n: string) => { wiped.push(n); return { addEventListener: () => {} }; }; vi.stubGlobal('indexedDB', store);
  q = await import('../../src/lib/offline-queue.js');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); hold.step = () => undefined; });

const seal = async (words: unknown, k: CryptoKey) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, ct: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(words)))) }; };
const aKey = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
/** as static/early-help.js leaves it in the queue: with the tag the phone's hint holds */
const kept = async (ago = 0, tag?: string) => {
  const k = store.value(QUEUE, 'keys', 'k') as CryptoKey, hint = store.value(QUEUE, 'keys', 'hint') as { tag: string };
  store.write(QUEUE, 'keys', 'n', await seal({ at: Date.now() - ago, tag: tag ?? hint.tag }, k));
};
/** and beside it, with the man's short hash */
const beside = async (who = MAN, ago = 0) => { store.left(SPARE, ['keys']); const k = await aKey(); store.write(SPARE, 'keys', 'k', k); store.write(SPARE, 'keys', 'n', await seal({ at: Date.now() - ago, who: await tagOf(who) }, k)); };
/** is he asked? @see "when he pressed" below for the time */
const take = async (...a: Parameters<typeof q.takeEarlyTap>) => Boolean(await q.takeEarlyTap(...a));
const there = (name: string) => store.rows(name).keys.includes('n');

describe('the note in the queue', () => {
  beforeEach(async () => { await q.rememberSignedIn(MAN); });
  it('the man it names is asked, once, and the note goes', async () => {
    await kept(); const open = connections.open; expect(await take(MAN, false, 10)).toBe(true); expect([there(QUEUE), await take(MAN, false, 10), connections.open]).toEqual([false, false, open]);
  });
  it('up to the minutes, and not after them; an old one goes', async () => {
    await kept(9 * MIN); expect(await take(MAN, false, 10)).toBe(true); await kept(11 * MIN); expect([await take(MAN, false, 10), there(QUEUE)]).toEqual([false, false]);
  });
  it('another man is not asked, and it goes', async () => { await kept(); expect([await take(OTHER, false, 10), there(QUEUE)]).toEqual([false, false]); });
  it('nobody is known: it waits for him', async () => { await kept(); expect([await take('', false, 10), there(QUEUE), await take(MAN, false, 10)]).toEqual([false, true, true]); });
  it('MCSA says that nobody is signed in: whoever is here is asked, once, whoever pressed; not when it is old, or nobody can say how old', async () => {
    await kept(); await q.forgetSignedIn(); expect([await take('', false, 10, true), there(QUEUE), await take('', false, 10, true)]).toEqual([true, false, false]);
    await q.rememberSignedIn(MAN); for (const ago of [11 * MIN, -60 * MIN]) { await kept(ago); expect([await take('', false, 10, true), there(QUEUE)]).toEqual([false, false]); }
  });
  it('nobody is known and its time is up: it goes', async () => { await kept(11 * MIN); expect([await take('', false, 10), there(QUEUE)]).toEqual([false, false]); });
  it('no signal, and the hint says who was here: he is asked', async () => { await kept(); expect([await take('', true, 10), there(QUEUE)]).toEqual([true, false]); });
  it('no signal, and the note is not the hint\'s man\'s: nobody is asked', async () => { await kept(0, 'somebody'); expect([await take('', true, 10), there(QUEUE)]).toEqual([false, false]); });
  it('no hint any more, and a note that names nobody: nobody is asked', async () => { const k = store.value(QUEUE, 'keys', 'k') as CryptoKey; await q.forgetSignedIn(); store.write(QUEUE, 'keys', 'n', await seal({ at: Date.now() }, k)); expect(await take('', true, 10)).toBe(false); });
  it('F310: no signal, and somebody has just come in: it may not be his, so it waits', async () => { await kept(); cookie = 'mcsa_here=0123456789abcdef'; expect([await take('', true, 10), there(QUEUE)]).toEqual([false, true]); cookie = ''; expect(await take('', true, 10)).toBe(true); });
  it('once he is known, who has just come in does not matter', async () => { await kept(); cookie = 'mcsa_here=0123456789abcdef'; expect(await take(MAN, false, 10)).toBe(true); });
  it('a clock put back: asked if it is known who is here, by name or by the hint; otherwise it goes', async () => {
    await kept(-60 * MIN); expect(await take(MAN, false, 10)).toBe(true); await kept(-60 * MIN); expect(await take('', true, 10)).toBe(true); await kept(-60 * MIN); expect([await take('', false, 10), there(QUEUE)]).toEqual([false, false]);
  });
  it('one that can\'t be read goes, and nobody is asked', async () => { store.write(QUEUE, 'keys', 'n', await seal({ at: Date.now() }, await aKey())); expect([await take(MAN, false, 10), there(QUEUE)]).toEqual([false, false]); });
  it('two open pages: only one of them asks', async () => { await kept(); expect((await Promise.all([take(MAN, false, 10), take(MAN, false, 10)])).filter(Boolean)).toHaveLength(1); });
  it('no note: nothing is written, and the store is closed', async () => { const seen: string[] = [], open = connections.open; hold.step = (w) => { seen.push(w); return undefined; }; expect(await take(MAN, false, 10)).toBe(false); expect([seen.includes('delete'), connections.open]).toEqual([false, open]); });
  it('the store fails: false, and it is closed', async () => { await kept(); const open = connections.open; hold.step = (w) => (w === 'delete' ? Promise.reject(new Error('gone')) : undefined); expect([await take(MAN, false, 10), connections.open]).toEqual([false, open]); });
});
it('no queue on this phone: false, and none is made', async () => { expect([await take(MAN, true, 10), store.seen(QUEUE), store.seen(SPARE)]).toEqual([false, undefined, undefined]); });

describe('L826: the note beside the queue', () => {
  it('the man it names is asked, once; the note goes, and the store with it', async () => {
    await beside(); const open = connections.open; expect(await take(MAN, false, 10)).toBe(true); expect([there(SPARE), connections.open]).toEqual([false, open]); await vi.waitFor(() => expect(wiped).toContain(SPARE)); expect(await take(MAN, false, 10)).toBe(false);
  });
  it('another man is not asked, and it goes', async () => { await beside(OTHER); expect([await take(MAN, false, 10), there(SPARE)]).toEqual([false, false]); });
  it('nobody is known, hint or not: it waits, and the store stays', async () => { await beside(); const open = connections.open; expect([await take('', true, 10), there(SPARE), wiped, connections.open]).toEqual([false, true, [], open]); expect(await take(MAN, false, 10)).toBe(true); });
  it('MCSA says that nobody is signed in: asked, once', async () => { await beside(); expect([await take('', false, 10, true), there(SPARE), await take('', false, 10, true)]).toEqual([true, false, false]); });
  it('its time is up: it goes, whoever is here', async () => { await beside(MAN, 11 * MIN); expect([await take(MAN, false, 10), there(SPARE)]).toEqual([false, false]); await beside(MAN, 11 * MIN); expect([await take('', false, 10), there(SPARE)]).toEqual([false, false]); });
  it('one that can\'t be read goes', async () => { await beside(); store.write(SPARE, 'keys', 'k', await aKey()); expect([await take(MAN, false, 10), there(SPARE)]).toEqual([false, false]); });
  it('two open pages: only one of them asks', async () => { await beside(); expect((await Promise.all([take(MAN, false, 10), take(MAN, false, 10)])).filter(Boolean)).toHaveLength(1); });
  it('a browser that can\'t list its stores: it is found all the same, and none is made', async () => {
    const list = store.databases; Object.assign(store, { databases: undefined }); expect(await take(MAN, false, 10)).toBe(false); expect(store.seen(SPARE)).toBeUndefined();
    await beside(); expect(await take(MAN, false, 10)).toBe(true); Object.assign(store, { databases: list });
  });
  it('listing fails: it is still looked for', async () => { await beside(); hold.step = (w) => (w === 'databases' ? Promise.reject(new Error('no')) : undefined); expect(await take(MAN, false, 10)).toBe(true); });
  it('it opens late: he is not held up, and it is closed again', async () => {
    await beside(); let go = () => {}; const slow = new Promise<void>((ok) => { go = ok; }); hold.step = (w) => (w === 'open' ? slow : undefined); const open = connections.open;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); let is: unknown = 'waiting'; void take(MAN, false, 10).then((v) => { is = v; });
    for (let i = 0; i < 80 && is === 'waiting'; i++) { await vi.advanceTimersByTimeAsync(250); for (let j = 0; j < 6; j++) await new Promise((ok) => setImmediate(ok)); }
    expect(is).toBe(false); go(); for (let j = 0; j < 20; j++) await new Promise((ok) => setImmediate(ok)); expect([connections.open, there(SPARE)]).toEqual([open, true]);
  });
});

describe('whoever only looks', () => {
  it('never touches a queue that is not there', async () => { const seen: string[] = []; hold.step = (w) => { seen.push(w); return undefined; }; expect([await q.signedInHint(), seen]).toEqual([false, ['databases']]); });
  it('one that opens after it was given up is closed again', async () => {
    await q.rememberSignedIn(MAN); let go = () => {}; const slow = new Promise<void>((ok) => { go = ok; }), open = connections.open; hold.step = (w) => (w === 'open' ? slow : undefined);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); let is: unknown = 'waiting'; void q.signedInHint().then((v) => { is = v; });
    for (let i = 0; i < 80 && is === 'waiting'; i++) { await vi.advanceTimersByTimeAsync(250); for (let j = 0; j < 6; j++) await new Promise((ok) => setImmediate(ok)); }
    expect(is).toBe(false); go(); for (let j = 0; j < 20; j++) await new Promise((ok) => setImmediate(ok)); expect(connections.open).toBe(open);
  });
});
it('when he pressed comes with it, from either place; nothing where the clock was put back since', async () => {
  await q.rememberSignedIn(MAN); const from = Date.now(), at = async () => (await q.takeEarlyTap(MAN, false, 10) as { at?: number }).at;
  await kept(3 * MIN); expect(Math.abs(Number(await at()) - (from - 3 * MIN))).toBeLessThan(2000); await kept(-60 * MIN); expect(await q.takeEarlyTap(MAN, false, 10)).toEqual({ at: undefined }); await beside(MAN, 2 * MIN); expect(Math.abs(Number(await at()) - (from - 2 * MIN))).toBeLessThan(2000);
});
it('the last second of the ten minutes still counts; no note is never fresh', () => {
  vi.useFakeTimers({ now: Date.parse('2027-01-01T08:00:00Z') }); const ago = (s: number) => q.freshTap({ at: Date.now() - s * 1000 }, 10, true);
  expect([ago(600), ago(601), q.freshTap(undefined, 10, true), q.freshTap(undefined, 10, false)]).toEqual([true, false, false, false]);
});
it('a store that fails says a plain "no", from either place, and is closed', async () => {
  await q.rememberSignedIn(MAN); const open = connections.open; await beside(); hold.step = (w) => (w === 'delete' || w === 'get' ? Promise.reject(new Error('gone')) : undefined);
  expect(await q.takeEarlyTap(MAN, false, 10)).toBe(false); expect(connections.open).toBe(open);
});
