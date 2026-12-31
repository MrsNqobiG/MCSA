import { expect, it, vi } from 'vitest';
import { Component } from '../../src/lib/mockup/logic.js';
import { wire } from '../../src/lib/mockup-runtime/wire.js';
/** "I'm not safe right now", for everybody who can press it: what goes to the team, as whom, and what the page keeps about it. The numbers come first in every case. */
type Host = Record<string, unknown>;
const press = (host: Host, state: object = {}, start = 'home') => {
  const h = { whenSessionKnown: (fn: () => void) => fn(), signedIn: () => true, raiseTicket: vi.fn(), ...host }, known = Object.keys(h);
  // the design's other calls to the app answer nothing; the ones the press may do without are really missing
  const maybe = ['pressed', 'requestOpen', 'tryAgain', 'noAnswer', 'knownOut', 'stillOut', 'hintedOffline', 'checkAgain', 'outElsewhere', 'pressedNow'];
  const all = new Proxy(h as Host, { get: (t, k: string) => (known.includes(k) ? t[k] : maybe.includes(k) ? undefined : () => undefined) });
  const logic = wire(new Component({ startScreen: start, startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), all as never);
  logic.setState(state); logic.renderVals().crisisNotSafe();
  return { now: () => logic.state as unknown as Record<string, unknown>, s: logic.state as unknown as Record<string, unknown>, sent: h.raiseTicket.mock.calls };
};
const NAMELESS = [['not_safe', { notHim: true }]], out = { signedIn: () => false };

it('signed in, Crisis features on: his request goes as his, an older question goes, and he is told that he was not asked', () => {
  const r = press({}, { consents: [true, true, false, false], x_askNow: 'kept' }); expect(r.sent).toEqual([['not_safe']]); expect(r.s).toMatchObject({ screen: 'help', x_askNow: '', x_off: false, x_unasked: true });
});
it.each([['off', { consents: [true, false, false, false] }], ['none read yet', { consents: [] }]])('signed in, Crisis features %s: he is asked, and nothing goes', (_, state) => { const r = press({ outElsewhere: () => false }, state); expect(r.sent).toEqual([]); expect(r.s).toMatchObject({ x_askNow: 'asking', screen: 'help' }); });
it('logged out in another tab: nobody is signed in, so it goes without a name; with the switch on here it still goes', () => { const r = press({ outElsewhere: () => true }, { consents: [true, false, false, false] }); expect(r.sent).toEqual(NAMELESS); expect(r.s).toMatchObject({ x_askNow: '', x_off: true, x_unasked: false }); expect(press({ outElsewhere: () => true }, { consents: [true, true, false, false] }).sent).toEqual([['not_safe']]); });
it('nobody signed in: at once, without a name, and an open question is gone; also with an app that can do nothing more', () => { const r = press(out, { x_askNow: 'gone' }); expect(r.sent).toEqual(NAMELESS); expect(r.s).toMatchObject({ x_askNow: '', x_off: true, x_unasked: false }); });
it('nobody signed in, and one of this page has no answer: that one is tried, none is added; it loses the name only when no answer came about who is here', () => { for (const noAnswer of [false, true]) { const tryAgain = vi.fn(() => true); expect(press({ ...out, tryAgain, noAnswer: () => noAnswer, knownOut: () => true }).sent).toEqual([]); expect(tryAgain.mock.calls).toEqual([[noAnswer]]); } });
it('the phone knows that he was signed in, and there is no signal: he is asked, and the page knows when he pressed', () => { const pressedNow = vi.fn(), r = press({ ...out, hintedOffline: () => true, noAnswer: () => true, pressedNow }); expect(pressedNow).toHaveBeenCalledTimes(1); expect(r.sent).toEqual([]); expect(r.s.x_askNow).toBe('asking'); });
it('MCSA has never said who is here: nothing goes and he is told, also with an app that can do nothing more; one under way is tried', () => {
  expect(press({ ...out, noAnswer: () => true })).toMatchObject({ sent: [], s: { x_ticket: 'notTried' } }); const checkAgain = vi.fn(); expect(press({ ...out, noAnswer: () => true, knownOut: () => false, tryAgain: () => true, checkAgain }, { x_ticket: 'trying' })).toMatchObject({ sent: [], s: { x_ticket: 'trying' } }); expect(checkAgain).toHaveBeenCalledTimes(1);
});
it('a second press while one is still going: what he already said about the name stands, unless this one says that it is not him', () => {
  expect(press({ requestOpen: () => true }, { consents: [true, true], x_off: true, x_unasked: false }).s).toMatchObject({ x_off: true, x_unasked: false });
  expect(press({ requestOpen: () => false }, { consents: [true, true], x_off: true, x_unasked: false }).s).toMatchObject({ x_off: false, x_unasked: true });
  expect(press({ ...out, requestOpen: () => true }, { x_off: false, x_unasked: true }).s).toMatchObject({ x_off: true, x_unasked: false });
});
it('MCSA said that nobody is signed in: the phone is looked at once more before that press goes. Somebody is here since: his switch decides, or he is asked; no answer now: nothing goes', () => {
  const after = (now: Host, state: object = {}) => { const host: Host = { ...out, noAnswer: () => false, knownOut: () => true, hintedOffline: () => false }; host.stillOut = (fn: () => void) => { Object.assign(host, now); fn(); }; return press2(host, state); };
  const press2 = (host: Host, state: object) => { const live = { ...host, signedIn: () => (host.signedIn as () => boolean)(), noAnswer: () => (host.noAnswer as () => boolean)(), knownOut: () => (host.knownOut as () => boolean)(), hintedOffline: () => (host.hintedOffline as () => boolean)() }; return press(live, state); };
  expect(after({}).sent).toEqual(NAMELESS); expect(after({ signedIn: () => true }, { consents: [true, true] }).sent).toEqual([['not_safe']]);
  for (const now of [{ signedIn: () => true }, { hintedOffline: () => true, noAnswer: () => true, knownOut: () => false }]) expect(after(now, { consents: [true, false] })).toMatchObject({ sent: [], s: { x_askNow: 'asking', screen: 'help' } });
  expect(after({ noAnswer: () => true, knownOut: () => false })).toMatchObject({ sent: [], s: { x_ticket: 'notTried' } });
});
it('the app hears of every press first; from HELP itself no second HELP goes into the history', () => { const pressed = vi.fn(), a = press({ pressed }, { screen: 'help', hist: ['home'], consents: [true, true] }), b = press({ pressed }, { consents: [true, true] }, 'settings'); expect(pressed).toHaveBeenCalledTimes(2); expect(a.s.hist).toEqual(['home']); expect(b.s.screen).toBe('help'); });
it('the phone remembers him, but he has logged out in another tab: without a name, and no question; also where nobody could check', () => { for (const noAnswer of [false, true]) { const r = press({ ...out, hintedOffline: () => true, noAnswer: () => noAnswer, outElsewhere: () => true }); expect(r.sent).toEqual(NAMELESS); expect(r.s).toMatchObject({ x_askNow: '', x_off: true }); } });
it('who is here takes longer than a moment: he reads that nothing has gone yet, and that line goes with the answer; a quick answer shows none', () => {
  vi.useFakeTimers(); try {
    for (const which of ['whenSessionKnown', 'stillOut'] as const) for (const slow of [true, false]) {
      let answer = () => {}; const host: Host = { ...out, knownOut: () => true, noAnswer: () => false, [which]: (fn: () => void) => { answer = fn; } }, r = press(host);
      vi.advanceTimersByTime(slow ? 300 : 299); expect(Boolean(r.now().x_looking), `${which}, ${slow}`).toBe(slow); answer(); vi.advanceTimersByTime(5000); expect(Boolean(r.now().x_looking)).toBe(false);
    }
  } finally { vi.useRealTimers(); }
});
/** what is on HELP for a state the page can be in */
const shown = (host: Host, state: object) => { const h = { whenSessionKnown: () => {}, signedIn: () => true, ...host }, known = Object.keys(h); const logic = wire(new Component({ startScreen: 'help', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), new Proxy(h as Host, { get: (t, k: string) => (known.includes(k) ? t[k] : () => undefined) }) as never); logic.setState({ consents: [true, true, false, false], ...state }); return logic.renderVals() as unknown as { askNow: boolean; ticketLine: string; askNowWhy: string }; };
it('a question he has not answered is never taken away: signed in, with the switch on, he still sees it', () => { for (const q of ['asking', 'still', 'again', 'asked']) expect(shown({}, { x_askNow: q }).askNow, q).toBe(true); expect(shown({}, { x_askNow: '' }).askNow).toBe(false); expect(shown({ signedIn: () => false, hintedOffline: () => false }, { x_askNow: 'asking' }).askNow).toBe(false); });
it('while we look, the line says so, and nothing older stands there', () => { expect(shown({}, { x_looking: true, x_ticket: 'sent' }).ticketLine).toContain('Nothing has been sent yet.'); expect(shown({}, { x_ticket: 'sent' }).ticketLine).toBe('Sent to the on-call team.'); });
