// L949, sixteenth review: what becomes of a press that waited for "who is signed in here". Every state it can be in, against the rules of the operator (23 Dec) and of the file itself.
import { expect, it } from 'vitest';
import { pressAnswered } from '../../src/lib/press-answer.js';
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
    for (const s of [{ waits: true }, { question: 'asking' }, { question: 'gone' }, { waits: true, open: true }, { question: 'gone', open: true }]) expect(at({ ...s, on, just, now: 'b' })).toEqual({ ask: '' });
    expect(at({ question: 'asking', open: true, on, just, now: 'b' }), 'on the request of the man who pressed').toEqual({ join: true, ask: '' });
    expect(at({ on, just, now: 'b' })).toEqual({});
  }
});
it('the phone knew nobody at the press, and somebody is signed in now: he is asked, and never told that he pressed', () => {
  for (const s of [...PRESSED, { question: 'gone' }]) for (const on of bools) for (const just of bools) for (const open of bools) expect(at({ ...s, on, just, open, then: '', now: 'b' })).toEqual({ ask: 'still' });
});
