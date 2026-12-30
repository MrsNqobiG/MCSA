import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { CHECKED, CHECKING, checkNow, keepWords, NO_ANSWER, NO_ANSWER_BUTTON, SENDING, STILL_NONE } from '../../src/lib/keep-words.js';

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
/** one form on the page, sent */
const form = (controller = new AbortController(), formElement = {} as HTMLFormElement, cancel = () => {}) => ({ controller, formElement, cancel });
describe('a form that got no answer keeps the page and his words', () => {
  const send = async (type: string, line?: string) => { const say = vi.fn(), update = vi.fn(async () => {}), controller = new AbortController(); await keepWords(say, line)(form(controller))!({ result: { type }, update }); vi.advanceTimersByTime(60_000); return [say.mock.calls.flat(), update.mock.calls.length, controller.signal.aborted]; };
  it('no answer: the line, and the page is left as it is', async () => expect(await send('error')).toEqual([['', NO_ANSWER], 0, false]));
  it('a form that is only a button does not speak of his words', async () => { expect((await send('error', NO_ANSWER_BUTTON))[0]).toEqual(['', NO_ANSWER_BUTTON]); expect(NO_ANSWER_BUTTON).not.toMatch(/typed/); });
  it.each(['success', 'failure', 'redirect'])('%s: as always, and the old line goes', async (t) => expect(await send(t)).toEqual([[''], 1, false]));
  it('a line that stalls: after 15 seconds he is told, and the try is given up', () => {
    const say = vi.fn(), controller = new AbortController(); keepWords(say)(form(controller)); vi.advanceTimersByTime(14_999); expect([say.mock.calls.flat(), controller.signal.aborted]).toEqual([[''], false]);
    vi.advanceTimersByTime(1); expect([say.mock.calls.flat(), controller.signal.aborted]).toEqual([['', NO_ANSWER], true]);
  });
  it('while it is on its way he is told so, and pressing again sends nothing twice; another form still goes', async () => {
    const sending = vi.fn(), cancel = vi.fn(), one = {} as HTMLFormElement, press = keepWords(vi.fn(), undefined, sending), first = press(form(undefined, one, cancel))!;
    expect([press(form(undefined, one, cancel)), cancel.mock.calls.length, sending.mock.calls.flat()]).toEqual([undefined, 1, [true]]);
    expect(press(form(undefined, {} as HTMLFormElement, cancel))).toBeTypeOf('function'); expect(cancel).toHaveBeenCalledTimes(1);
    await first({ result: { type: 'success' }, update: async () => { expect(sending.mock.calls.flat(), 'over before the page shows the answer').toEqual([true, true, false]); } });
    expect(press(form(undefined, one, cancel)), 'answered: it can go again').toBeTypeOf('function'); vi.advanceTimersByTime(15_000);
    expect(sending.mock.calls.flat().reduce((n, on) => n + (on ? 1 : -1), 0), 'given up: nothing is said to be on its way').toBe(0); expect(press(form(undefined, one, cancel))).toBeTypeOf('function');
  });
  it('a slow new page is not "no answer"', async () => { const say = vi.fn(), done = keepWords(say)(form())!; await done({ result: { type: 'success' }, update: async () => { vi.advanceTimersByTime(20_000); } }); expect(say.mock.calls.flat()).toEqual(['']); });
  it('no form of ours leaves a lost answer to the error page', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'), bare = readdirSync('src/routes', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svelte') && /use:enhance(?!=)/.test(readFileSync(`src/routes/${f}`, 'utf8')));
    expect(bare.filter((f) => !/kitForm\([^)]*onNoAnswer/s.test(readFileSync(`src/routes/${f}`, 'utf8')))).toEqual(['showcase/kit/+page.svelte']); // the kit's own sample page
  });
  it('nor does a form with its own way of handling the answer', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'), read = (f: string) => readFileSync(`src/routes/${f}`, 'utf8');
    const own = readdirSync('src/routes', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svelte') && /use:enhance=/.test(read(f)));
    expect(own.length).toBeGreaterThan(5); expect(own.filter((f) => !/keepWords\(|result\.type === 'error'/.test(read(f)))).toEqual([]);
  });
});
describe('"Check now"', () => {
  const press = async (answer: () => Promise<{ ok: boolean }>, readAgain = vi.fn(async () => {})) => { vi.stubGlobal('location', { href: 'https://mcsa.test/x' }); vi.stubGlobal('fetch', vi.fn(answer)); const said: string[] = []; await checkNow((l) => said.push(l), readAgain); return [said, readAgain.mock.calls.length]; };
  it('the page came, but not what he asked about: never called up to date', async () => expect(await press(async () => ({ ok: true }), vi.fn(async () => false) as never)).toEqual([[CHECKING, STILL_NONE], 1]));
  it('MCSA answers: the page is read again', async () => expect(await press(async () => ({ ok: true }))).toEqual([[CHECKING, CHECKED], 1]));
  it('asks MCSA for this very page, and gives up after 15 seconds; an old browser that cannot give up still asks', async () => {
    const stop = vi.spyOn(AbortSignal, 'timeout'); await press(async () => ({ ok: true })); expect(stop.mock.calls).toEqual([[15_000]]); expect(vi.mocked(fetch).mock.calls).toEqual([['https://mcsa.test/x', { signal: stop.mock.results[0].value }]]);
    stop.mockRestore(); vi.stubGlobal('AbortSignal', {}); expect((await press(async () => ({ ok: true })))[0]).toEqual([CHECKING, CHECKED]);
  });
  it('every line says something, and none of them says that it was not saved', () => { for (const l of [NO_ANSWER, NO_ANSWER_BUTTON, CHECKING, STILL_NONE, CHECKED, SENDING]) { expect(l.length).toBeGreaterThan(5); expect(l).not.toMatch(/not saved|wasn't saved/i); } });
  it.each([['no answer', async () => { throw new Error('down'); }], ['an error', async () => ({ ok: false })]] as const)('%s: the page is left as it is, with his words', async (_w, a) => expect(await press(a)).toEqual([[CHECKING, STILL_NONE], 0]));
  it('it answers, and the reading fails after all', async () => expect((await press(async () => ({ ok: true }), vi.fn(async () => { throw new Error('x'); })))[0]).toEqual([CHECKING, STILL_NONE]));
});
