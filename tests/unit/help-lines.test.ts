import { describe, expect, it, vi } from 'vitest';
import { Component } from '../../src/lib/mockup/logic.js';
import overrides from '../../config/copy-overrides.v0.json';
import { wire } from '../../src/lib/mockup-runtime/wire.js';

/** What stands under the numbers for each state of a request, whose name it carries, and what his answers send. One wrong line here tells a man that somebody was told when nobody was. */
const COPY = overrides.additions as unknown as Record<string, { value: string }>, say = (k: string) => COPY[k].value, HE = 'synthetic', named = (k: string) => say(k).replace('{handle}', HE);
const page = (state: object = {}, host: Record<string, unknown> = {}) => {
  const h: Record<string, unknown> = { signedIn: () => true, handle: () => HE, raiseTicket: vi.fn(), whenSessionKnown: (fn: () => void) => fn(), ...host };
  const all = new Proxy(h, { get: (t, k: string) => (k in t ? t[k] : ['requestOpen', 'tryAgain', 'noAnswer', 'hintedOffline'].includes(k) ? undefined : () => undefined) });
  const logic = wire(new Component({ startScreen: 'help', startOverlay: '', boardMode: true, dmUnlocked: true, rallyTiming: 'tiered' }), all as never); logic.setState(state);
  const v = () => logic.renderVals() as unknown as Record<string, any>; return { v, s: () => logic.state as unknown as Record<string, unknown>, sent: h.raiseTicket as ReturnType<typeof vi.fn> };
};
const line = (state: object) => page(state).v().ticketLine;

describe('the line about his request', () => {
  it.each([['sending', 'ticketSending'], ['sent', 'ticketSent'], ['sentNoName', 'ticketSentNoName'], ['sentNoReply', 'ticketSentNoReply'], ['sentOnly', 'ticketSent'], ['queued', 'ticketQueued'], ['queuedOurs', 'ticketQueuedOurs'], ['queuedOther', 'ticketQueuedOther'], ['sentNamed', 'ticketSentNamed'], ['queuedNotSure', 'ticketQueuedNotSure'], ['nameStays', 'ticketNameStays'], ['notTried', 'ticketNotTried'], ['notTaken', 'ticketNotTaken'], ['notSure', 'ticketNotSure'], ['notSaved', 'ticketNotSaved'], ['signedOut', 'ticketSignedOut']])('%s', (state, key) => { expect(line({ x_ticket: state })).toBe(say(key)); });
  it('nothing asked for: no line', () => { expect([line({}), line({ x_ticket: '' })]).toEqual(['', '']); });
  it.each([['alerted', 'ticketAlerted'], ['taken', 'ticketTaken'], ['nobody_yet', 'ticketNobodyYet'], ['closed', 'ticketClosed']])('sent as his, and the server says %s; never for one that is not sent', (state, key) => {
    const at = Date.UTC(2026, 11, 31, 10, 5); expect(line({ x_ticket: 'sent', x_where: { state, at } })).toBe(say(key)); expect(line({ x_ticket: 'queued', x_where: { state, at } })).toBe(say('ticketQueued'));
  });
  it('it went, and his name could not be taken off: said only where he had said that it is not him', () => { expect([line({ x_ticket: 'sentOnly', x_off: true }), line({ x_ticket: 'sentOnly', x_off: false }), line({ x_ticket: 'sent', x_off: true })]).toEqual([say('ticketStillNamed'), say('ticketSent'), say('ticketSent')]); });
  it('while we look who is here: "nothing has gone" only where that is certain; else the line stays with one about the new press', () => {
    for (const x_ticket of ['', undefined, 'notTried', 'notSaved', 'notTaken', 'signedOut', 'queued', 'queuedOurs', 'queuedOther']) expect(line({ x_ticket, x_looking: true }), String(x_ticket)).toBe(say('askNowLooking'));
    for (const [x_ticket, key] of [['sending', 'ticketSending'], ['sent', 'ticketSent'], ['queuedNotSure', 'ticketQueuedNotSure'], ['notSure', 'ticketNotSure']]) expect(line({ x_ticket, x_looking: true }), x_ticket).toBe(`${say(key)} ${say('askNowLookingToo')}`);
  });
  it('a demo says so beside any line about a request, and not where nothing was asked for or he is signed out', () => {
    const demo = (o: object) => page(o).v().ticketDemo; expect([demo({ x_demo: true, x_ticket: 'sent' }), demo({ x_demo: true, x_kept: 'SYNTH' }), demo({ x_demo: true, x_kept: 'SYNTH', x_ticket: 'signedOut' })]).toEqual(Array(3).fill(say('ticketDemo')));
    expect([demo({ x_demo: true }), demo({ x_demo: true, x_ticket: 'signedOut' }), demo({ x_demo: false, x_ticket: 'sent' })].map((x) => x || '')).toEqual(['', '', '']);
  });
});
describe('about an older request, and what stands beside the line', () => {
  it('on HELP only: trying comes before what it was', () => {
    const older = (o: object) => page(o).v().olderLine; expect([older({ x_trying: true, x_kept: 'SYNTH' }), older({ x_kept: 'SYNTH' }), older({}), older({ screen: 'home', x_kept: 'SYNTH' }), older({ screen: 'home', x_trying: true })]).toEqual([say('helpTrying'), 'SYNTH', '', '', '']); expect(page().v().gap).toBe(' ');
  });
  it('his messages with the team are linked once the server has his request, until it is closed', () => {
    const link = (state?: string, x_ticket = 'sent') => page({ x_ticket, x_where: state ? { state, at: 0 } : null }).v().ticketLink; expect([link(), link('alerted'), link('taken'), link('closed'), link('taken', 'queued'), link(undefined, 'sentOnly')]).toEqual([say('ticketLink'), say('ticketLink'), say('ticketLinkTaken'), '', '', '']);
  });
  it('"look again" and when we looked: only for one that is sent as his', () => {
    const more = (o: object) => page(o).v().helpMore, at = new Date(2026, 11, 31, 9, 5).getTime(); expect([more({ x_ticket: 'sent' }).again, more({ x_ticket: 'queued' }).again, more({ x_ticket: 'sent' }).looked]).toEqual([say('lookAgain'), '', '']);
    expect(more({ x_ticket: 'sent', x_where: { state: 'taken', at } }).looked).toBe(say('lookedAt').replace('{time}', '09:05')); expect(more({ screen: 'home', x_ticket: 'sent' })).toBeNull();
  });
  it('sent without being asked: whose name it carries, with the way to take it off, while there is one to take off', () => {
    const as = (o: object, host = {}) => page({ x_unasked: true, ...o }, host).v().helpMore.sentAs, his = { line: named('sentAs'), label: named('sentAsNot') };
    for (const x_ticket of ['sending', 'queued', 'sent']) expect(as({ x_ticket }), x_ticket).toEqual(his); for (const x_ticket of ['nameStays', 'notTaken', '', 'sentNoName']) expect(as({ x_ticket }), x_ticket).toBeNull();
    for (const x_ticket of ['notSure', 'notSaved', 'notTaken']) { expect(as({ x_ticket }, { unanswered: () => true }), `${x_ticket}, still tried or perhaps there`).toEqual(his); expect(as({ x_ticket }, { unanswered: () => false }), `${x_ticket}, over`).toBeNull(); expect(as({ x_ticket, x_unasked: false }, { unanswered: () => true })).toBeNull(); } expect(as({ x_ticket: 'signedOut' }, { unanswered: () => true })).toBeNull();
    expect([as({ x_ticket: 'sent', x_unasked: false }) || null, as({ x_ticket: 'sent' }, { handle: () => '' }) || null]).toEqual([null, null]); expect(his.line).toContain(HE);
  });
  it('after a heavy check-in: "told" only where he was', () => {
    const rest = { breathe: say('heavyBreathe'), talk: say('heavyTalk'), notNow: say('heavyNotNow') }, heavy = (o: object) => page(o).v().helpMore.heavy; expect([heavy({ x_heavy: true }), heavy({ x_heavy: true, x_heavyTold: true }), heavy({})]).toEqual([{ told: '', ...rest }, { told: say('heavyTold'), ...rest }, null]);
  });
});
describe('the question, and what his answers send', () => {
  it('whose phone it is: his name where one is known, none once nobody is signed in', () => {
    const q = (x_askNow: string, host = {}) => { const v = page({ x_askNow }, host).v(); return [v.askNowWho, v.askNowNotHimLabel]; }; expect(q('asking')).toEqual([named('askNowWho'), named('askNowNotHim')]); expect(q('asking', { handle: () => '' })).toEqual(['', say('askNowNotHimUnknown')]); expect(q('gone')).toEqual(['', '']);
    const away = page({ screen: 'home', x_askNow: 'asking' }).v(); expect([away.askNowWho, away.askNowNotHimLabel]).toEqual(['', say('askNowNotHimUnknown')]);
  });
  it.each([['asking', false, [['not_safe', { askedNow: true }]], false], ['asking', true, [['not_safe']], false], ['gone', false, [['not_safe', { notHim: true }]], true]])('Yes (%s, switch %s)', (x_askNow, on, sent, off) => { const p = page({ x_askNow, consents: [true, on] }); p.v().askNowYes(); expect(p.sent.mock.calls).toEqual(sent); expect(p.s()).toMatchObject({ x_askNow: '', x_off: off, x_unasked: false }); });
  it('"not him": it goes without a name, and the question goes', () => { const p = page({ x_askNow: 'asking', x_unasked: true }); p.v().askNowNotHim(); expect(p.sent.mock.calls).toEqual([['not_safe', { notHim: true }]]); expect(p.s()).toMatchObject({ x_askNow: '', x_off: true, x_unasked: false }); });
  it('the button under the numbers is the same press as the one before them', () => { const p = page({ consents: [true, true] }); p.v().helpNotSafeTap(); expect(p.sent.mock.calls).toEqual([['not_safe']]); });
});
