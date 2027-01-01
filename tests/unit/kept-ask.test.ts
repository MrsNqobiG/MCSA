import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeptAsk } from '../../src/lib/kept-ask.js';

/** L946: which request he is asked about, and what his answer is an answer to. A new press is never taken for an answer about an older one. */
const T = Date.parse('2026-12-28T08:00:00Z'), DAY = 86_400_000, OLD = { clientRef: 'old', tappedAt: T - DAY }, OWN = { clientRef: 'own', tappedAt: T - 5000 };
let free = true, f: Record<'show' | 'send' | 'drop', ReturnType<typeof vi.fn>>, ask: ReturnType<typeof createKeptAsk>;
beforeEach(() => { vi.useFakeTimers({ now: T }); free = true; f = { show: vi.fn(), send: vi.fn(), drop: vi.fn() }; ask = createKeptAsk({ ...f, free: () => free } as never); });
afterEach(() => vi.useRealTimers());
const shown = () => f.show.mock.calls.flat();

describe('one kept from before', () => {
  it('he is asked, nothing goes meanwhile, and his yes sends that very one, with its own time and the time of his yes', () => {
    expect(ask.holds('old')).toBe(false); ask.need(OLD, false); expect([shown(), ask.holds('old'), ask.holds('other')]).toEqual([['kept'], true, false]);
    expect(ask.yes({ askedNow: true })).toBe(true); expect(f.send.mock.calls, 'as one from before: the queue sends it').toEqual([[OLD, { tappedAt: T - DAY, askedNow: true, yesAt: T }, false]]);
    expect([ask.holds('old'), ask.yes(undefined), f.send.mock.calls.length, f.drop.mock.calls.length], 'answered: the next press is a new one').toEqual([false, false, 1, 0]);
  });
  it('his switch is on by now: no one-time yes, but still when he said it', () => { ask.need(OLD, false); ask.yes(undefined); expect(f.send.mock.calls[0][1]).toEqual({ tappedAt: T - DAY, yesAt: T }); });
  it('"No" takes that one off the phone, once', () => { ask.need(OLD, false); ask.no(); ask.no(); expect([f.drop.mock.calls, ask.holds('old')]).toEqual([[['old', false, true, false]], false]); });
  it('"I\'m not him": a new request, and his stays on the phone for him, not asked about again now', () => {
    ask.need(OLD, false); expect(ask.yes({ notHim: true })).toBe(false); expect([ask.holds('old'), shown().length, f.send.mock.calls.length, f.drop.mock.calls.length]).toEqual([true, 1, 0, 0]);
  });
  it('the sign-in ends while he is asked: whoever answers makes a new request, and "No" deletes nothing', () => {
    ask.need(OLD, false); ask.signedOut(); ask.no(); expect([ask.yes({ notHim: true }), f.drop.mock.calls.length, ask.holds('old'), shown().length]).toEqual([false, 0, true, 1]);
  });
});
describe('a new press while an older one waits for his answer', () => {
  it.each([['yes', () => ask.yes({ askedNow: true })], ['yes, with his switch on', () => ask.yes(undefined)], ['no', () => ask.no()]] as const)('%s: it is about the new one; the older one stays and is not brought up again in this visit', (_w, answer) => {
    ask.need(OLD, false); ask.pressed(); expect(answer()).toBeFalsy();
    expect([f.send.mock.calls.length, f.drop.mock.calls.length, ask.holds('old'), shown().length]).toEqual([0, 0, true, 1]);
  });
  it('the older one is heard of after the press: his question is not changed under his thumb, and it is asked later', () => {
    free = false; ask.need(OLD, false); expect(shown()).toEqual([]); expect(ask.yes({ askedNow: true })).toBe(false); expect(ask.holds('old')).toBe(true);
    expect(shown()).toEqual([]); free = true; expect(ask.holds('old')).toBe(true); expect(shown()).toEqual(['kept']);
  });
});
describe('the request made on this page', () => {
  it('its question comes at once, in place of an older one\'s; the older one is not deleted by a "No"', () => {
    ask.need(OLD, false); free = false; ask.need(OWN, true); expect(shown()).toEqual(['kept', 'asked']); ask.no(); expect([f.drop.mock.calls, ask.holds('old'), ask.holds('own')]).toEqual([[['own', false, false, false]], true, false]);
  });
  it('pressed again before he answered: still that one, with the time of this press', () => {
    ask.need(OWN, true); vi.setSystemTime(T + 60_000); ask.pressed(); expect(ask.yes({ askedNow: true })).toBe(true);
    expect(f.send.mock.calls).toEqual([[{ clientRef: 'own', tappedAt: T + 60_000 }, { tappedAt: T + 60_000, askedNow: true, yesAt: T + 60_000 }, true]]); expect(OWN.tappedAt).toBe(T - 5000);
  });
  it('"I\'m not him", or the sign-in has ended: this one goes, without a name', () => {
    ask.need(OWN, true); ask.signedOut(); expect(ask.yes({ notHim: true })).toBe(true); expect(f.send.mock.calls[0][1]).toEqual({ tappedAt: T - 5000, notHim: true, askedNow: false, answeredAt: T });
  });
  it('one from before that he said yes to, and that is refused once more, is still one from before: never without a name', () => {
    ask.need(OLD, false); ask.yes({ askedNow: true }); ask.need(OLD, true); expect(shown(), 'asked again, never left with nothing').toEqual(['kept', 'kept']);
    expect([ask.yes({ notHim: true }), ask.holds('old'), f.send.mock.calls.length]).toEqual([false, true, 1]);
  });
});
it('two from before: one at a time, the next when the first is answered', () => {
  ask.need(OLD, false); ask.need({ clientRef: 'older', tappedAt: undefined }, false); expect(shown()).toEqual(['kept']); expect([ask.holds('older'), ask.holds('old'), shown().length]).toEqual([true, true, 1]);
  ask.no(); expect(f.drop.mock.calls).toEqual([['old', false, true, false]]); expect(ask.holds('older')).toBe(true); expect(shown().length).toBe(2);
  ask.yes(undefined); expect(f.send.mock.calls).toEqual([[{ clientRef: 'older', tappedAt: undefined }, { tappedAt: undefined, yesAt: T }, false]]);
});
it('he turns the switch on: nothing is held any more, and no question is open', () => {
  expect(ask.allowed()).toEqual([]); ask.need(OWN, true); ask.need(OLD, false); expect(ask.allowed(), 'the one made here last').toEqual([OLD, OWN]); expect([ask.holds('old'), ask.holds('own'), ask.yes(undefined), ask.allowed()]).toEqual([false, false, false, []]);
  ask.need(OLD, false); expect(shown().length, 'refused again after all: he is asked again').toBe(2);
});
it('the phone is cleared, or another man is here: nothing of his is asked about, held or sent any more, and a new one is his own', () => {
  ask.need(OLD, false); ask.clear(); expect([ask.holds('old'), ask.yes(undefined), ask.allowed(), f.send.mock.calls.length]).toEqual([false, false, [], 0]);
  ask.need(OLD, true); expect(f.show.mock.calls.at(-1), 'it is not remembered as one from before').toEqual(['asked']);
});
describe('the phone is looked at again while he is asked', () => {
  it('it is gone: the question goes, once, and "No" would delete nothing; still there, or made on this page: it stays', () => {
    ask.need(OLD, false); expect(ask.stillThere(['x', 'old'])).toBe(false); expect(ask.stillThere([])).toBe(true); expect(ask.stillThere([])).toBe(false); ask.no(); expect([f.drop.mock.calls.length, ask.holds('old')]).toEqual([0, false]);
    ask.need(OWN, true); expect(ask.stillThere([])).toBe(false); expect(ask.yes({ askedNow: true })).toBe(true);
  });
  it('one that waits behind the question is gone: he is not asked about it later; one with no reference can not be looked for', () => {
    ask.need(OLD, false); ask.need({ clientRef: 'two', tappedAt: T }, false); expect(ask.stillThere(['old'])).toBe(false); expect([ask.holds('two'), ask.holds('old')]).toEqual([false, true]);
    ask.clear(); ask.need({ clientRef: undefined, tappedAt: T }, false); expect(ask.stillThere([])).toBe(false);
    ask.need(OWN, true); ask.stillThere([]); expect(ask.allowed(), 'neither the one made on this page nor one that can not be looked for is dropped').toEqual([{ clientRef: undefined, tappedAt: T }, OWN]);
  });
});
describe('he had pressed again before MCSA asked for his yes', () => {
  const TWICE = { ...OWN, pressedAt: T - 1000 };
  it('the time of that press goes with his yes, also where the switch is on by now, and for one from before', () => {
    ask.need(TWICE, true); ask.yes({ askedNow: true }); expect(f.send.mock.calls[0].slice(0, 2)).toEqual([TWICE, { tappedAt: T - 5000, pressedAt: T - 1000, askedNow: true, yesAt: T }]); ask.need(TWICE, true); expect(ask.allowed()).toEqual([TWICE]);
    ask.need({ ...OLD, pressedAt: -1 }, false); ask.yes(undefined); expect(f.send.mock.calls[1], 'its copy has that time already').toEqual([{ ...OLD, pressedAt: -1 }, { tappedAt: T - DAY, yesAt: T }, false]);
  });
  it('pressed once more while he is asked: that is its time now, and the older one is taken out of its copy', () => { ask.need(TWICE, true); ask.pressed(); ask.yes(undefined); const [k, marks] = f.send.mock.calls[0]; expect(k).toEqual({ clientRef: 'own', tappedAt: T }); expect('pressedAt' in marks && marks.pressedAt === undefined).toBe(true); ask.need(OWN, true); ask.pressed(); ask.yes(undefined); expect('pressedAt' in f.send.mock.calls[1][1]).toBe(false); });
});
describe('he said no to it: this page never sends it, whether or not the phone could delete it', () => {
  it('refused from then on, and never asked about again, also when it is read from the phone once more', () => {
    expect(ask.refused('old', T)).toBe(false); ask.need(OLD, false); ask.no(); expect([ask.refused('old', T - DAY), ask.refused('old', T + 1), ask.refused('other', T)]).toEqual([true, true, false]);
    ask.need(OLD, false); ask.need(OLD, true); expect([shown().length, ask.holds('old'), ask.allowed()]).toEqual([1, false, []]);
  });
  it('one with no reference is known by its time: a press after that no is a new request; one whose time nobody knows is taken for the refused one', () => {
    ask.need({ clientRef: undefined, tappedAt: T - 1 }, false); ask.no(); expect([T - 1, T, T + 1, undefined].map((t) => ask.refused(undefined, t))).toEqual([true, true, false, true]);
    ask.need({ clientRef: undefined, tappedAt: T + 1 }, false); expect(shown().length).toBe(2);
  });
  it('another man, or a cleared phone: his no is not held against anybody', () => { ask.need(OLD, false); ask.no(); ask.clear(); expect(ask.refused('old', T)).toBe(false); });
  it.each([['the phone never kept it, and MCSA surely has not got it', { kept: false }, true, true], ['it may have arrived', { kept: false, unsure: true }, true, false], ['the phone kept it', { kept: true }, true, false], ['nobody said whether it was kept', {}, true, false], ['one from before', { kept: false }, false, false]] as const)('%s: that is what a missing copy means', (_w, o, own, never) => {
    ask.need({ ...OWN, ...o }, own); ask.no(); expect(f.drop.mock.calls).toEqual([['own', never, !own, false]]);
  });
});
describe('an older one that only this page has', () => {
  const HELD = { ...OLD, kept: false, held: true };
  it('the phone\'s list says nothing about it: it stays, he is asked again when he is free, and nobody says it is gone', () => {
    free = false; ask.need(HELD as never, false); expect(shown()).toEqual([]); expect(ask.stillThere([])).toBe(false); free = true; expect(ask.stillThere([])).toBe(false); expect([shown(), ask.holds('old')]).toEqual([['kept'], true]);
    expect(ask.stillThere([]), 'he is being asked: it is still there').toBe(false); expect(shown()).toEqual(['kept']);
  });
  it('the phone could not be read: he is asked all the same, and one that the phone keeps is not forgotten', () => {
    free = false; ask.need(HELD as never, false); ask.need({ clientRef: 'kept', tappedAt: T }, false); free = true; ask.stillThere(null); expect(shown()).toHaveLength(1); expect([ask.holds('old'), ask.holds('kept')]).toEqual([true, true]);
  });
  it('his "No" to it takes nothing off the phone, and the page is told that it was never there', () => {
    ask.need(HELD as never, false); ask.no(); expect(f.drop.mock.calls).toEqual([['old', true, expect.anything(), expect.anything()]]);
  });
});
