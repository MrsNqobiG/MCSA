import { expect, it, vi } from 'vitest';
import { Component } from '../../src/lib/mockup/logic.js';
import overrides from '../../config/copy-overrides.v0.json';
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
it('nobody signed in, and one of this page has no answer: that one is tried, none is added; it loses the name only when no answer came about who is here', () => { for (const noAnswer of [false, true]) { const tryAgain = vi.fn(() => true); expect(press({ ...out, tryAgain, noAnswer: () => noAnswer, knownOut: () => true }).sent).toEqual([]); expect(tryAgain.mock.calls).toEqual([[noAnswer, undefined]]); } });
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
it('a press that had to wait for who is here: its own time goes with it, whichever way it goes, and whom the phone named then; one that did not wait says nothing of a time', () => {
  vi.useFakeTimers(); try {
    for (const wait of [5000, 0]) {
      let answer = () => {}; const T = Date.now(), at = wait ? { at: T } : {}, hold = { named: () => 'him', whenSessionKnown: (fn: () => void) => { answer = fn; } }, go = (host: Host, state: object = {}) => { vi.setSystemTime(T); const r = press({ ...hold, ...host }, state); vi.advanceTimersByTime(wait); answer(); return r; };
      expect(go({}, { consents: [true, true] }).sent).toEqual(wait ? [['not_safe', { at: T }]] : [['not_safe']]); expect(go({ ...out, outElsewhere: () => true }).sent).toEqual([['not_safe', { notHim: true, ...at }]]); expect(go(out).sent).toEqual([['not_safe', { notHim: true, ...at }]]);
      const tryAgain = vi.fn(() => true), checkAgain = vi.fn(), pressedNow = vi.fn(), tap = expect.objectContaining({ at: T, who: 'him' }); go({ ...out, noAnswer: () => true, tryAgain, checkAgain }); expect(tryAgain.mock.calls).toEqual([[false, wait ? T : undefined]]); expect(checkAgain.mock.calls).toEqual([[tap]]);
      go({ pressedNow }, { consents: [true, false] }); go({ ...out, hintedOffline: () => true, pressedNow }); expect(pressedNow.mock.calls).toEqual([[tap], [tap]]);
      const again = vi.fn(() => true); go({ ...out, tryAgain: again }); expect(again.mock.calls).toEqual([[false, wait ? T : undefined]]);
    }
    // the phone is looked at once more: still the time of the first tap, also where somebody is here after all
    const T = Date.now(); let later = () => {}; const r = press({ ...out, knownOut: () => true, stillOut: (fn: () => void) => { later = fn; } }); vi.advanceTimersByTime(4000); later(); expect(r.sent).toEqual([['not_safe', { notHim: true, at: T }]]);
    let here = false; const U = Date.now(), s = press({ signedIn: () => here, knownOut: () => true, stillOut: (fn: () => void) => { later = fn; } }, { consents: [true, true] }); vi.advanceTimersByTime(4000); here = true; later(); expect(s.sent).toEqual([['not_safe', { at: U }]]);
  } finally { vi.useRealTimers(); }
});
/** what is on HELP for a state the page can be in */
const shown = (host: Host, state: object) => { const h = { whenSessionKnown: () => {}, signedIn: () => true, ...host }, known = Object.keys(h); const logic = wire(new Component({ startScreen: 'help', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), new Proxy(h as Host, { get: (t, k: string) => (known.includes(k) ? t[k] : () => undefined) }) as never); logic.setState({ consents: [true, true, false, false], ...state }); return logic.renderVals() as unknown as { askNow: boolean; ticketLine: string; askNowWhy: string }; };
it('a question he has not answered is never taken away: signed in, with the switch on, he still sees it', () => { for (const q of ['asking', 'still', 'again', 'asked']) expect(shown({}, { x_askNow: q }).askNow, q).toBe(true); expect(shown({}, { x_askNow: '' }).askNow).toBe(false); expect(shown({ signedIn: () => false, hintedOffline: () => false }, { x_askNow: 'asking' }).askNow).toBe(false); });
it('while we look: "nothing has been sent" only where that is sure; else the line about his request stays, and only this press is said to wait', () => {
  const NONE = 'Nothing has been sent', line = (x_ticket: string | undefined, x_looking = true) => shown({}, { x_looking, x_ticket }).ticketLine;
  for (const t of ['', undefined, 'notTried', 'notSaved', 'notTaken', 'signedOut', 'queued', 'queuedOurs', 'queuedOther']) expect(line(t), String(t)).toBe(overrides.additions.askNowLooking.value); expect(overrides.additions.askNowLooking.value).toContain(NONE);
  for (const t of ['sending', 'sent', 'sentNoReply', 'sentNoName', 'sentOnly', 'sentNamed', 'nameStays', 'notSure', 'queuedNotSure']) { expect(line(t), t).toBe(`${line(t, false)} ${overrides.additions.askNowLookingToo.value}`); expect(line(t)).not.toContain(NONE); expect(line(t, false).length).toBeGreaterThan(9); }
  expect(line('', false)).toBe('');
});
it('asked, he said No: a press before it that went nowhere is not sent or asked about later; a request on its way keeps its line', () => {
  for (const host of [{ ...out, hintedOffline: () => true }, { signedIn: () => true }]) { const r = press(host, { consents: [true, false], x_ticket: 'notTried' }); expect(r.now()).toMatchObject({ x_askNow: 'asking', x_ticket: '' }); }
  for (const [t, after] of [['notTried', ''], ['queued', 'queued'], ['sent', 'sent']]) { const a = asked({}, { x_askNow: 'asking', x_ticket: t }); a.v().askNowNo(); expect(a.s()).toMatchObject({ x_askNow: '', x_ticket: after }); }
});

/** HELP with a question on it: what he reads, and what each answer sends */
const asked = (host: Host, state: object) => {
  const h = { whenSessionKnown: () => {}, signedIn: () => true, raiseTicket: vi.fn(), askedNo: vi.fn(), ...host }, known = Object.keys(h), maybe = ['noAnswer', 'knownOut', 'hintedOffline', ...(host.askedNo === undefined && 'askedNo' in host ? ['askedNo'] : [])];
  const logic = wire(new Component({ startScreen: 'help', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), new Proxy(h as Host, { get: (t, k: string) => (known.includes(k) ? t[k] : maybe.includes(k) ? undefined : () => undefined) }) as never);
  logic.setState({ consents: [true, true, false, false], ...state }); const v = () => logic.renderVals() as unknown as Record<string, string | boolean | undefined> & { askNowYes: () => void; askNowNo: () => void };
  return { v, s: () => logic.state as unknown as Record<string, unknown>, sent: h.raiseTicket.mock.calls, no: h.askedNo };
};
const words = (k: string) => (overrides.additions as Record<string, { value: string }>)[k].value;
it('every question says which press it is about, in its own words; one about this very press says nothing more', () => {
  for (const [q, key] of [['early', 'askNowEarly'], ['kept', 'askNowKept'], ['again', 'askNowAgain'], ['gone', 'askNowGone']]) expect(asked({}, { x_askNow: q }).v(), q).toMatchObject({ askNow: true, askNowEarly: words(key), askNowWhy: 'ask-now-why' });
  for (const q of ['asked', 'still', 'asking']) { const v = asked({}, { x_askNow: q }).v(); expect([v.askNow, v.askNowEarly, v.askNowWhy], q).toEqual([true, '', undefined]); }
  expect(asked({}, { x_askNow: 'gone' }).v().askNowQuestion).toBe(words('askNowNoName')); expect(asked({}, { x_askNow: 'kept' }).v()).toMatchObject({ askNowQuestion: words('askNowQuestion'), askNowYesLabel: words('askNowYes'), askNowNoLabel: words('askNowNoKept') }); expect(asked({}, { x_askNow: 'early' }).v().askNowNoLabel).toBe(words('askNowNo'));
});
it('who sees a question: a man signed in, one whose phone remembers him, and anybody when it is about a request without a name; only on HELP', () => {
  const out = { signedIn: () => false }, hinted = { ...out, hintedOffline: () => true };
  expect([asked(out, { x_askNow: 'asking' }).v().askNow, asked(hinted, { x_askNow: 'asking' }).v().askNow, asked(out, { x_askNow: 'gone' }).v().askNow, asked({}, { x_askNow: 'asking', screen: 'home' }).v().askNow]).toEqual([false, true, true, false]);
});
it('the button on HELP: there for a man signed in or remembered, not while a request is under way, nor beside a question about this press; one about an older request leaves it', () => {
  const button = (host: Host, state: object) => asked(host, state).v().helpNotSafe, out = { signedIn: () => false };
  expect([button({}, {}), button({ ...out, hintedOffline: () => true }, {}), button({}, { x_askNow: 'kept' })]).toEqual([true, true, true]);
  expect([button(out, {}), button({ ...out, hintedOffline: () => false }, {}), button({}, { screen: 'home' }), button({}, { x_ticket: 'sending' }), button({}, { x_askNow: 'asking' }), button({}, { x_askNow: 'kept', x_ticket: 'sending' })]).toEqual([false, false, false, false, false, false]);
});
it('his Yes: without a name where nobody is signed in; as his where his switch is on; else as a yes for this one request. The question goes', () => {
  const yes = (host: Host, state: object) => { const a = asked(host, state); a.v().askNowYes(); expect(a.s().x_askNow).toBe(''); return a.sent; };
  expect(yes({}, { x_askNow: 'gone' })).toEqual([['not_safe', { notHim: true }]]); expect(yes({}, { x_askNow: 'asking' })).toEqual([['not_safe']]);
  for (const [host, consents] of [[{}, [true, false]], [{ signedIn: () => false, hintedOffline: () => true }, [true, true]]] as const) expect(yes(host, { x_askNow: 'asking', consents })).toEqual([['not_safe', { askedNow: true }]]);
});
it('his No: the question goes, nothing is sent, and the app is told, if it wants to be', () => { const a = asked({}, { x_askNow: 'kept' }); a.v().askNowNo(); expect([a.s().x_askNow, a.sent, a.no.mock.calls.length]).toEqual(['', [], 1]); const b = asked({ askedNo: undefined }, { x_askNow: 'kept' }); b.v().askNowNo(); expect(b.s().x_askNow).toBe(''); });
