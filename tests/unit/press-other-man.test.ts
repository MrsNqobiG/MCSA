import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/** L949, eighteenth review: an earlier request of this page that is another man's than the one who is here now. */
const T = Date.parse('2027-01-01T08:00:00Z'), MIN = 60_000, sent: Record<string, unknown>[] = [], said: string[] = [], dropped: unknown[] = [];
let answer: () => Promise<Response>, here = 'a', r: ReturnType<typeof createHelpRequester>, listeners: Set<() => void>;
const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
const none = () => Promise.reject(new Error('no signal')), ok = () => json(200, { ok: true, line: 'sentNoName' }), tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
beforeEach(() => {
  listeners = new Set(); sent.length = said.length = dropped.length = 0; here = 'a'; answer = none;
  vi.useFakeTimers({ now: T }); vi.stubGlobal('navigator', { onLine: false }); vi.stubGlobal('window', { addEventListener: (_: string, f: () => void) => listeners.add(f), removeEventListener: (_: string, f: () => void) => listeners.delete(f) });
  r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { said.push(s); }, askNow: (k) => { dropped.push(k); }, whoIsHere: () => here, pageHandle: () => '', fetchImpl: ((_u: string, o: { body: string; keepalive?: boolean }) => { sent.push({ ...JSON.parse(o.body), ...(o.keepalive ? { last: true } : {}) }); return answer(); }) as unknown as typeof fetch });
});
afterEach(() => { r.cancel(); vi.useRealTimers(); vi.unstubAllGlobals(); });
/** the first man's request, this old and unsent */
const his = async (age: number, opts = {}) => { here = 'a'; answer = none; await r.start(opts); await tick(age); const ref = r.ref(); here = 'b'; sent.length = said.length = 0; return ref; };

it.each([['start', 1000], ['start', 7 * MIN], ['tryAgain', 1000], ['tryAgain', 7 * MIN]] as const)('the man who is here now presses (%s, %i ms later) while an earlier request of another man is unsent: his is a request of its own, and the other goes on without a name', async (how, age) => {
  const first = await his(age, { askedNow: true }); if (how === 'tryAgain') expect(r.tryAgain(false, Date.now())).toBe(false);
  await r.start(); await tick(); const own = r.ref(); expect(own).not.toBe(first); expect(said.at(-1)).toBe('queued');
  const mine = sent.filter((b) => b.clientRef === own); expect(mine).toHaveLength(1); expect(mine[0]).not.toHaveProperty('notHim'); expect(mine[0]).not.toHaveProperty('pressedSeconds');
  answer = ok; await tick(MIN); const other = sent.filter((b) => b.clientRef === first); expect(other.length).toBeGreaterThan(0); expect(other.at(-1)).toMatchObject({ notHim: true }); expect(other.at(-1)).not.toHaveProperty('askedNow'); expect(other.at(-1)).not.toHaveProperty('pressedSeconds');
  const n = sent.length; await tick(10 * MIN); expect(sent, 'each is answered: never again').toHaveLength(n); expect(listeners.size).toBe(0);
});
it.each([['it went', ok], ['it was refused', () => json(400, { ok: false, helpUrl: '/help' })], ['his yes is wanted', () => json(403, { ok: false, reason: 'consent_required' })]] as const)('the man who is here reads nothing of it, and is asked nothing: %s', async (_, end) => {
  await his(1000); r.notHis(); expect(said).toEqual(['']); expect([r.open(), r.unanswered(), r.ref(), r.keptRef()]).toEqual([false, false, undefined, undefined]);
  await tick(20_000); answer = end; await tick(2 * MIN); expect(sent.length).toBeGreaterThan(1); expect(said).toEqual(['']); expect(dropped).toEqual([]); expect(listeners.size).toBe(0);
});
it('found out only at its next try: the same', async () => { await his(1000); answer = ok; await tick(MIN); expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ notHim: true }); expect(said).toEqual(['']); });
it('its tries were spent: it gets new ones, and goes when signal is back, though the phone had kept a copy', async () => {
  const ref = await his(7 * MIN); r.notHis(); await tick(); expect(sent).toHaveLength(1); await tick(7 * MIN); expect(sent).toHaveLength(6); answer = ok; expect(listeners.size).toBe(1); [...listeners][0](); await tick(); expect(sent).toHaveLength(7); expect(sent[6].clientRef).toBe(ref); expect(said).toEqual(['']);
});
it.each([1000, 7 * MIN])('a press of the man who made it, that waited for "who is here" (%i ms old), is told beside it, and the man who is here reads nothing', async (age) => {
  const ref = await his(age), pressed = Date.now(); await tick(3000); sent.length = said.length = 0; answer = ok; expect(r.carries(pressed)).toBe(true); expect(r.tryAgain(false, pressed, true)).toBe(true); await tick();
  expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ clientRef: ref, notHim: true, pressedSeconds: age > 1e5 ? expect.any(Number) : 3 }); expect(said.filter(Boolean)).toEqual([]);
});
it('the man who is here has made one of his own by then: that press still goes with the other', async () => {
  const ref = await his(1000), pressed = Date.now(); await tick(2000); await r.start(); const own = r.ref(); sent.length = 0; answer = ok; expect(r.tryAgain(false, pressed, true)).toBe(true); await tick(); expect(sent.filter((b) => b.pressedSeconds !== undefined).map((b) => b.clientRef)).toEqual([ref]); expect(r.ref()).toBe(own);
});
it('nobody was named at the press: nothing is set apart by this phone\'s word alone', async () => {
  here = ''; await r.start(); const ref = r.ref(); here = 'b'; said.length = 0; r.notHis(); r.notHis(true); expect([r.ref(), said]).toEqual([ref, []]); await r.start(); expect(r.ref()).toBe(ref);
});
it('somebody was: not while the phone names nobody, or him; whoever has just joined here is another man', async () => {
  await r.start(); const ref = r.ref(); here = ''; r.notHis(); here = 'a'; r.notHis(); expect(r.ref()).toBe(ref); r.notHis(true); expect(r.ref()).toBeUndefined();
});
it('the man who is here logs out: it gets one last try that outlives the page, without a name; one that was answered gets none', async () => {
  const ref = await his(1000); r.notHis(); sent.length = 0; expect(r.cancel()).toBe('signedOut'); await tick(); expect(sent).toEqual([expect.objectContaining({ clientRef: ref, notHim: true, last: true })]); expect(sent[0]).not.toHaveProperty('pageHandle'); await tick(10 * MIN); expect(sent).toHaveLength(1); expect(listeners.size).toBe(0);
  await his(1000); r.notHis(); answer = ok; await tick(MIN); sent.length = 0; r.cancel(); await tick(); expect(sent).toEqual([]);
});
it('the phone\'s queue speaks of it by its reference: it goes again, and the man who is here reads nothing', async () => {
  const ref = await his(1000); r.notHis(); await tick(7 * MIN); said.length = sent.length = 0; expect(r.notHisSession(ref)).toBe(true); expect(sent).toHaveLength(1); expect(r.noYes(ref)).toBe('going'); expect(r.sessionOver(ref)).toBe(true); expect(r.settledByQueue(ref, true, 'sent', { notHim: true })).toBe(true); expect(r.notHisSession('another')).toBe(false); expect(said).toEqual([]); expect(listeners.size).toBe(0);
});
