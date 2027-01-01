// L949, sixteenth review: what becomes of a press that waited for "who is signed in here". Every state it can be in, against the rules of the operator (23 Dec) and of the file itself.
import { expect, it, vi } from 'vitest';
import { askLate, momentAgo, pressAnswered, pressedSince, tapNow, waitedSince } from '../../src/lib/press-answer.js';
const at = (s: object) => pressAnswered({ signedIn: true, on: true, then: 'a', now: 'a', waits: false, question: '', just: false, open: false, ...s });
const PRESSED = [{ waits: true }, { question: 'asking' }], bools = [true, false];

it('nobody is signed in: a press of a moment ago goes at once, whatever else is on the page', () => {
  for (const p of PRESSED) for (const open of bools) for (const then of ['a', '']) expect(at({ ...p, signedIn: false, just: true, open, then })).toEqual({ go: true });
});
it('nobody is signed in, pressed longer ago: on the earlier request where that can be, and else he is asked, never dropped', () => {
  expect(at({ signedIn: false, question: 'asking', open: true })).toEqual({ join: true, ask: 'gone' }); expect(at({ signedIn: false, question: 'asking' })).toEqual({ ask: 'gone' });
  for (const open of bools) expect(at({ signedIn: false, waits: true, open })).toEqual({ ask: 'gone' });
  for (const question of ['again', 'still', 'gone']) { expect(at({ signedIn: false, question })).toEqual({ ask: 'gone' }); expect(at({ signedIn: false, question, open: true })).toEqual({}); }
  for (const just of bools) for (const open of bools) expect(at({ signedIn: false, just, open }), 'he pressed nothing').toEqual({});
});
it('the man who pressed, with Crisis features on: a press of a moment ago goes as his', () => { for (const p of PRESSED) for (const open of bools) for (const then of ['a', '']) expect(at({ ...p, just: true, open, then, now: then })).toEqual({ go: true }); });
it('longer ago, or with Crisis features off: never by itself as a new request', () => {
  for (const [on, just] of [[true, false], [false, true], [false, false]]) { expect(at({ on, just, waits: true })).toEqual({ ask: 'again' }); expect(at({ on, just, question: 'asking' }), 'the question stays').toEqual({}); expect(at({ on, just, question: 'gone' })).toEqual({ ask: 'still' }); }
  expect(at({ question: 'asking', open: true })).toEqual({ join: true }); expect(at({ question: 'asking', open: true, on: false })).toEqual({});
  for (const question of ['', 'again', 'still', 'kept', 'early', 'asked']) for (const open of bools) expect(at({ question, open, just: true })).toEqual({});
});
it('another man is here than the one the phone named: he is asked nothing and nothing goes as his', () => {
  for (const on of bools) for (const just of bools) {
    for (const s of [{ waits: true }, { question: 'asking' }, { question: 'gone' }, { question: 'early' }, { question: 'gone', open: true, left: true }, { question: 'early', open: true, left: true }]) expect(at({ ...s, on, just, now: 'b' })).toEqual({ ask: '' });
    for (const s of [{ question: 'asking' }, { waits: true }]) for (const one of [{ open: true }, { left: true }]) expect(at({ ...s, ...one, on, just, now: 'b' }), 'on the request of the man who pressed, also where the phone could not keep that or its tries are spent').toEqual({ join: true, ask: '' });
    expect(at({ on, just, now: 'b' })).toEqual({});
  }
});
it('the phone knew nobody at the press, and somebody is signed in now: he is asked, and never told that he pressed', () => {
  for (const s of [...PRESSED, { question: 'gone' }, { question: 'early' }]) for (const on of bools) for (const just of bools) for (const open of bools) expect(at({ ...s, on, just, open, then: '', now: 'b' })).toEqual({ ask: 'still' });
});
it('pressed before the app was running, and it is that man who is signed in: his question stays as it is; nobody is: whoever is here is asked', () => { for (const on of bools) for (const just of bools) expect(at({ question: 'early', on, just })).toEqual({}); expect(at({ question: 'early', signedIn: false })).toEqual({ ask: 'gone' }); expect(at({ question: 'early', waits: true })).toEqual({ ask: 'again' }); });
it('an earlier request that only this page knows of: the man himself is asked as always', () => { expect(at({ question: 'asking', left: true })).toEqual({}); expect(at({ question: 'asking', left: true, signedIn: false })).toEqual({ ask: 'gone' }); });

/** how far each of the phone's two clocks has moved since the press */
const moved = (ran: number, set: number, f: () => unknown) => { const a = performance.now() + ran, b = Date.now() + set, x = vi.spyOn(performance, 'now').mockReturnValue(a), y = vi.spyOn(Date, 'now').mockReturnValue(b); try { return f(); } finally { x.mockRestore(); y.mockRestore(); } };
const HOUR = 3_600_000;
it.each([['five seconds on both', 5000, 5000, true], ['the phone slept: one clock stood still', 5000, HOUR, false], ['the clock was put back an hour', 5000, -HOUR, false], ['put back by half a second', 500, -500, true], ['an hour, and the clock put back by as much', HOUR, 5000, false], ['exactly the time', 30_000, 30_000, false], ['just under it', 29_000, 29_000, true]])('a moment ago: %s', (_w, ran, set, is) => {
  const tap = { ran: performance.now(), at: Date.now(), who: '' }; expect(moved(ran, set, () => momentAgo(tap, 30))).toBe(is);
});
it('what the press can\'t do is on the list of hazards and on the clinician\'s sheet: the other man sees nothing, so that press reaches nobody; and the last word about a second press can be lost', async () => {
  const { readFileSync } = await import('node:fs'), stpa = readFileSync('docs/safety/stpa-crisis-path.md', 'utf8').split('\n'), row = (n: string) => stpa.find((l) => l.startsWith(`| ${n} |`)) ?? '', sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8');
  expect(row('UCA-46')).toContain('a press that was waiting then reaches nobody'); expect(row('UCA-41')).toContain("the phone's last word about a second press gets no answer"); expect(sheet).toContain('nobody is told of a press that was waiting, unless'); expect(sheet).toContain("If the phone's own message about that second press gets no answer");
});
it('he never pressed: not a moment ago', () => { expect(momentAgo(null, 30)).toBe(false); });
it('the time of a press is told with the request only where the press had to wait', () => {
  const tap = tapNow('a'); expect([tap.who, Math.abs(tap.at - Date.now()) < 1000, Math.abs(tap.ran - performance.now()) < 1000]).toEqual(['a', true, true]); expect(waitedSince(tap)).toBeUndefined(); expect(moved(500, 500, () => waitedSince(tap))).toBeUndefined();
  for (const [ran, set] of [[2000, 2000], [0, 5000], [5000, -HOUR]]) expect(moved(ran, set, () => waitedSince(tap)), `${ran}, ${set}`).toBe(tap.at);
});
it('the phone says late that somebody was signed in: he is asked about this very press, and only the man it was', () => {
  const now = { yes: true, waits: true, tap: tapNow('a'), now: 'a', seconds: 30 }; expect(askLate(now)).toBe(true); expect(askLate({ ...now, tap: tapNow(''), now: '' })).toBe(true);
  for (const no of [{ yes: false }, { waits: false }, { tap: null }, { now: 'b' }, { now: '' }]) expect(askLate({ ...now, ...no }), JSON.stringify(no)).toBe(false); expect(moved(31_000, 31_000, () => askLate(now)), 'pressed too long ago').toBe(false);
});
it('a press on this page speaks for one from before the app ran only where it came after it, and is on the screen', () => {
  expect([pressedSince(5, 6, true), pressedSince(5, 5, true)]).toEqual([true, true]); for (const [at, last, live] of [[5, 4, true], [undefined, 6, true], [5, 0, true], [5, 6, false]] as const) expect(pressedSince(at, last, live), `${at} ${last} ${live}`).toBe(false); expect(pressedSince(-1, 0, true)).toBe(false);
});
