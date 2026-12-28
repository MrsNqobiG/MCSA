// L1101 (N4): the waits after a wrong PIN, and the script that covers the page. The behaviour in a browser: tests/e2e/pin-lock.spec.ts.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import { noTries, removeStoredPin, triesLeftIn, wrongTry } from '../../src/lib/pin-lock.js';
import cfg from '../../config/onboarding-part2.v0.json';

const store = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) }; };
let ls = store();
beforeEach(() => { ls = store(); vi.stubGlobal('localStorage', ls); vi.useFakeTimers({ now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('a wrong PIN', () => {
  it('costs nothing four times, then a wait that grows and stops growing', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(() => wrongTry())).toEqual([0, 0, 0, 0, 30, 60, 300, 300]);
  });
  it('the wait is still there after the page is loaded again, runs down, and a right PIN ends the count', () => {
    for (let i = 0; i < 5; i++) wrongTry();
    expect(triesLeftIn()).toBe(30);
    vi.advanceTimersByTime(10_000); expect(triesLeftIn()).toBe(20);
    vi.advanceTimersByTime(20_000); expect(triesLeftIn()).toBe(0);
    noTries(); expect(wrongTry()).toBe(0);
  });
  it('a phone clock set back never keeps him out longer than the longest wait; junk is no wait', () => {
    ls.setItem('mcsa.pin.tries.v1', JSON.stringify({ n: 9, until: Date.now() + 9e9 })); expect(triesLeftIn()).toBe(300);
    for (const junk of ['{', 'null', '{"n":"x"}', '5']) { ls.setItem('mcsa.pin.tries.v1', junk); expect(triesLeftIn()).toBe(0); }
  });
  it('turning the PIN off takes the count with it', () => { wrongTry(); removeStoredPin(); expect(ls.m.size).toBe(0); });
});

describe('the cover (static/theme-boot.js)', () => {
  const boot = fs.readFileSync('static/theme-boot.js', 'utf8');
  function run(at: string, { pin = true, open = '', left = '', cookie = '' } = {}) {
    const marks = new Set<string>(), T = store(), box = { made: 0 };
    if (pin) ls.setItem('mcsa.pin.v1', '{}');
    if (open) T.setItem('mcsa.open.v1', open);
    if (left) T.setItem('mcsa.left.v1', left);
    const url = new URL(at, 'https://x.test');
    const el = () => ({ appendChild: () => {}, setAttribute: () => {} });
    const document = { cookie, documentElement: { setAttribute: (k: string) => marks.add(k) }, getElementById: () => null, createElement: () => { box.made++; return el(); }, body: el() };
    new Function('localStorage', 'sessionStorage', 'document', 'window', 'addEventListener', 'location', 'setInterval', 'clearInterval', boot)(ls, T, document, {}, () => {}, url, () => 1, () => {});
    return { marks: [...marks], T, document };
  }
  it('no PIN: nothing is marked', () => { expect(run('/journal', { pin: false }).marks).toEqual([]); });
  it('a PIN: covered; opened on this visit: not; away longer than a minute: covered again', () => {
    expect(run('/journal').marks).toEqual(['data-locked']);
    expect(run('/journal', { open: '1' }).marks).toEqual([]);
    expect(run('/journal', { open: '1', left: String(Date.now() - 59_000) }).marks).toEqual([]);
    expect(run('/journal', { open: '1', left: String(Date.now() - 61_000) }).marks).toEqual(['data-locked']);
  });
  it('help is never covered: the help pages, worry, and the two help screens in the app', () => {
    for (const p of ['/help/numbers', '/help/someone-else', '/worried', '/signin', '/recover']) expect(run(p).marks, p).toContain('data-open');
    for (const p of ['/?screen=crisis', '/?screen=help&x=1']) expect(run(p).marks, p).toContain('data-on-help');
    for (const p of ['/', '/?screen=home', '/journal', '/helpful', '/?screen=crisisx']) expect(run(p).marks, p).toEqual(['data-locked']);
  });
  it('he has just signed in with his passphrase: open, and the note of it is taken out', () => {
    const { marks, T, document } = run('/?screen=home', { cookie: 'a=1; mcsa_in=1' });
    expect(marks).toEqual([]); expect(T.getItem('mcsa.open.v1')).toBe('1'); expect(document.cookie).toContain('max-age=0');
  });
  it('L1136: with no PIN the note goes too, and nothing else is written', () => {
    const { marks, T, document } = run('/?screen=home', { pin: false, cookie: 'a=1; mcsa_in=1' });
    expect(marks).toEqual([]); expect(T.m.size).toBe(0); expect(document.cookie).toBe('mcsa_in=; path=/; max-age=0; secure; samesite=strict');
  });
  it('the script and the app use one list of open pages and one time', () => {
    const list = /\/\^\\\/\((help[^)]*)\)/;
    expect(list.exec(boot)![1]).toBe(list.exec(fs.readFileSync('src/lib/pin-gate.svelte.js', 'utf8'))![1]);
    expect(boot).toContain(`> ${cfg.n4.relockAfterSeconds * 1000}`);
  });
  it('the way to help stands on the cover before the app\'s code, and never needs it', () => {
    expect(boot).toMatch(/help\.href = '\/help'/); expect(boot.indexOf('appendChild(nav)')).toBeLessThan(boot.indexOf('appendChild(here)'));
  });
});
