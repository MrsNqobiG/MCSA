import { beforeEach, expect, it, vi } from 'vitest';

/** G94 (found by the supervisor's review of PR 108): questions about who is here share one marker. A late "nobody" never takes it from a man
 *  the server has named, or from one it is just being asked about: what he kept under it could then not be proved his. */
const MARK = 'mcsa.journal.mark.v1';
const box = new Map<string, string>();
beforeEach(() => {
  vi.useRealTimers(); box.clear(); vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k), clear: () => box.clear() });
});
/** each call is a tab of its own: the module holds nothing they share but the phone */
const tab = async () => { vi.resetModules(); return import('../../src/lib/phone-mark'); };
const held = () => { let say = (_: boolean) => {}, fail = () => {}; const answer = new Promise<boolean>((ok, no) => { say = ok; fail = () => no(new Error('gone')); }); return { say, fail, ask: () => answer }; };
const his = (a: boolean) => a;

for (const other of ['this page', 'another tab']) {
  it(`he signs up while an older question is out (${other}); its late "nobody" leaves his marker`, async () => {
    const one = await tab(), two = other === 'this page' ? one : await tab(), me = held(), up = held();
    const q1 = one.under(me.ask, his), q2 = two.under(up.ask, his);
    up.say(true); const [, at] = await q2;
    expect(at).toBe(box.get(MARK));
    me.say(false); await q1;
    expect(box.get(MARK)).toBe(at);
  });
  it(`"nobody" comes while his sign-up is still out (${other}): the marker he signs up under is still there when it answers`, async () => {
    const one = await tab(), two = other === 'this page' ? one : await tab(), me = held(), up = held();
    const q1 = one.under(me.ask, his), q2 = two.under(up.ask, his);
    me.fail(); await expect(q1).rejects.toThrow('gone');
    up.say(true); const [, at] = await q2;
    expect(at).toBeTruthy(); expect(box.get(MARK)).toBe(at);
  });
}
it('something is kept under it while the question is out: the marker stays', async () => {
  const m = await tab(), me = held(), q = m.under(me.ask, his), at = m.mark();
  me.say(false); await q;
  expect(box.get(MARK)).toBe(at);
});
it('all of them say nobody, in any order: nothing is left', async () => {
  const m = await tab(), a = held(), b = held(), c = held(), all = [a, b, c].map((x) => m.under(x.ask, his));
  b.say(false); await all[1]; expect(box.get(MARK)).toBeTruthy();
  a.say(false); c.say(false); await Promise.all(all);
  expect([...box]).toEqual([]);
});
it('the page was closed before the answer: what it left goes with the next "nobody"', async () => {
  vi.useFakeTimers();
  const m = await tab(); void m.under(held().ask, his);
  await vi.advanceTimersByTimeAsync(61_000);
  const n = await tab(); await n.under(async () => false, his);
  expect([...box]).toEqual([]);
});
it('a log-out while the question is out: the late answer does not touch the next man’s marker', async () => {
  const m = await tab(), me = held(), q = m.under(me.ask, his);
  box.clear(); const next = m.mark();
  me.say(false); await q; expect(box.get(MARK)).toBe(next);
  const q3 = m.under(async () => { box.clear(); return true; }, his); await q3; expect([...box]).toEqual([]);
});
it('a marker from before is never taken by a question', async () => {
  box.set(MARK, 'older'); const m = await tab(); await m.under(async () => false, his);
  expect([...box]).toEqual([[MARK, 'older']]);
});
it('the page goes while it is still asking: what it made for the question goes with it, at once; another page that still asks keeps it', async () => {
  const page = new EventTarget(); vi.stubGlobal('window', page); vi.stubGlobal('addEventListener', page.addEventListener.bind(page)); vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page));
  try {
    const m = await tab(), me = held(), q = m.under(me.ask, his);
    page.dispatchEvent(new Event('pagehide')); expect([...box]).toEqual([]);
    me.say(true); await q; expect([...box]).toEqual([]); // brought back by the Back button with an old answer: he is asked about again
    const kept = m.mark(), again = held(), r = m.under(again.ask, his);
    page.dispatchEvent(new Event('pagehide')); expect(box.get(MARK)).toBe(kept);
    again.say(false); await r; expect([...box]).toEqual([[MARK, kept]]);
  } finally { vi.unstubAllGlobals(); }
});
