import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { browserStore, hold } from '../helpers/browser-store';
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
  expect([a.sent, a.left]).toEqual([2, 1]); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  await press('two'); const b = await run((_p, body) => body.clientRef === 'one' ? 'ask' : 'sent'); expect([b.went.length, b.sent, b.left], 'asked about at once: the next one still goes').toEqual([2, 1, 1]);
});
it('his answer is written into that copy, and only that one: closing the app now does not lose it', async () => {
  const at = Date.now() - 60_000; await press('one', at); await press('two', at); await q.enqueue('/api/checkin', { clientRef: 'one', moodId: 'm1' }, MAN);
  expect(await q.markKept('one', { askedNow: true, yesAt: Date.now() })).toBe(true); expect(await q.markKept('none', { notHim: true })).toBe(false);
  const by = Object.fromEntries((await run(() => 'sent')).went.filter(([p]) => p === HELP).map(([, b]) => [b.clientRef, b]));
  expect(by.one).toMatchObject({ askedNow: true, yesSeconds: 0, attemptedSeconds: 60, queuedBy: MAN, consented: true }); expect(by.one).not.toHaveProperty('yesAt'); expect(by.two).not.toHaveProperty('askedNow');
  expect(await q.markKept('one', {}), 'gone: never put back').toBe(false);
});
it('it was sent or cleared while his answer was being written: it is not put back', async () => {
  await press('one'); let once = false;
  hold.before = (names, mode) => { if (once || mode !== 'readwrite' || !names.includes('items')) return; once = true; return q.removeWhere(() => true); };
  expect(await q.markKept('one', { notHim: true })).toBe(false); hold.before = () => undefined; expect(await q.keptByPath()).toEqual({});
});
it('when he said yes: seconds ago, or that nobody can say', () => {
  expect([q.saidAt(undefined), q.saidAt(Date.now() - 5000), q.saidAt(Date.now() + 3600_000)]).toEqual([{}, { yesSeconds: 5 }, { yesSeconds: -1 }]);
});
