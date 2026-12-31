import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeptAsk } from '../../src/lib/kept-ask.js';
import { dropNotes, noteNo, saidNo } from '../../src/lib/said-no.js';
import { beginClearing, NO } from '../../src/lib/private-wipe.js';

/** L949 (twelfth gate): his "No, delete it" is written down on the phone, so a page opened later knows it too, until the copy is gone. */
let box: Map<string, string>, full = false;
beforeEach(() => {
  box = new Map(); full = false;
  const s = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('full'); box.set(k, v); }, removeItem: (k: string) => void box.delete(k) };
  vi.stubGlobal('localStorage', new Proxy(s, { ownKeys: () => [...box.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }));
});
afterEach(() => vi.unstubAllGlobals());

describe('his no, written down', () => {
  it('known to the next page, once however often he says it; another request is not', () => { expect(saidNo('a')).toBe(false); expect(noteNo('a')).toBe(true); noteNo('a'); expect([saidNo('a'), saidNo('b'), JSON.parse(box.get(NO)!)]).toEqual([true, false, ['a']]); });
  it('one with no reference can\'t be told from another, so it is not written down', () => { expect([noteNo(undefined), saidNo(undefined), box.size]).toEqual([false, false, 0]); });
  it('the newest twenty, and nothing but the references', () => { for (let i = 0; i < 25; i++) noteNo('r' + i); expect([saidNo('r4'), saidNo('r5'), saidNo('r24'), JSON.parse(box.get(NO)!).length]).toEqual([false, true, true, 20]); });
  it('a phone that keeps no settings says so, and what is not a list is nothing', () => { full = true; expect([noteNo('a'), saidNo('a')]).toEqual([false, false]); full = false; for (const bad of ['{', '{"a":1}', '[1,"a"]']) { box.set(NO, bad); expect(saidNo('a')).toBe(bad.includes('"a"]')); } });
  it('what is broken there is not carried on', () => { for (const [bad, then] of [['{', ['b']], ['{"a":1}', ['b']], ['[1,"a"]', ['a', 'b']]] as const) { box.set(NO, bad); expect(noteNo('b')).toBe(true); expect(JSON.parse(box.get(NO)!)).toEqual(then); } });
  it('the note goes when its copy has gone; one refused on this page stays, its copy may still be on its way to the phone', () => {
    noteNo('there'); noteNo('gone'); noteNo('here'); dropNotes(['there', 'other'], (r) => r === 'here'); expect(JSON.parse(box.get(NO)!)).toEqual(['there', 'here']);
    const was = vi.spyOn(localStorage, 'setItem'); dropNotes(['there'], (r) => r === 'here'); expect(was).not.toHaveBeenCalled(); dropNotes([], () => false); expect(box.has(NO), 'an empty list is not kept').toBe(false);
  });
});
describe('the page that asks', () => {
  const page = () => { const f = { show: vi.fn(), send: vi.fn(), drop: vi.fn() }; return { f, ask: createKeptAsk({ ...f, free: () => true, saidNo, noteNo } as never) }; };
  it('he said no on one page: the next one neither asks nor sends', () => {
    const one = page(); one.ask.need({ clientRef: 'old', tappedAt: 1 }, false); one.ask.no(); expect(one.f.drop.mock.calls).toEqual([['old', false, true, true]]); expect([one.ask.refusedHere('old'), one.ask.refusedHere('other')]).toEqual([true, false]);
    const next = page(); next.ask.need({ clientRef: 'old', tappedAt: 1 }, false); expect([next.ask.refused('old', 1), next.ask.refused('new', 1), next.ask.refusedHere('old'), next.f.show.mock.calls.length]).toEqual([true, false, false, 0]);
  });
  it('not written down: the page is told', () => { full = true; const one = page(); one.ask.need({ clientRef: 'old', tappedAt: 1 }, false); one.ask.no(); expect(one.f.drop.mock.calls[0][3]).toBe(false); });
  it('this phone never kept the one made here: that goes with his yes; it kept it, or nobody knows: nothing is said of it', () => {
    for (const [kept, says] of [[false, { kept: false }], [true, {}], [undefined, {}]] as const) { const p = page(); p.ask.need({ clientRef: 'own', tappedAt: 1, kept }, true); p.ask.yes({ askedNow: true }); expect(p.f.send.mock.calls[0][0]).toEqual({ clientRef: 'own', tappedAt: 1, ...says }); }
  });
});
describe('a log-out', () => {
  it.each([[false, 'the queue goes, and the note with it'], [true, 'only his request stays, and so does his no about it']] as const)('ended: %s (%s)', (ended, _why) => {
    vi.stubGlobal('document', { cookie: '' }); vi.stubGlobal('location', { pathname: '/x' }); vi.stubGlobal('sessionStorage', { clear: () => {}, removeItem: () => {}, getItem: () => null });
    noteNo('a'); box.set('mcsa.out.v1', ended ? 's' : 'w'); beginClearing(false, ended); expect(saidNo('a')).toBe(ended);
  });
});
