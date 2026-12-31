// The one form helper (src/lib/look/kit/form.js): a send that never gets an answer is stopped after 15 seconds and the page says so.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
type Opts = { onSubmit?: (s: unknown) => void; onResult?: () => void; onError?: () => void; onUpdated: (e: { form: { valid: boolean } }) => void; [k: string]: unknown };
const f = vi.hoisted(() => ({ opts: {} as unknown, gone: () => {} }));
vi.mock('sveltekit-superforms', () => ({ superForm: (_d: unknown, o: unknown) => { f.opts = o; return 'the form'; } }));
vi.mock('svelte', async (real) => ({ ...(await real<object>()), onDestroy: (fn: () => void) => { f.gone = fn; } }));
import { kitForm } from '../../src/lib/look/kit/form.js';

const make = (o?: { onDone?: () => void; onNoAnswer?: () => void }) => { expect(kitForm({} as never, o)).toBe('the form'); return f.opts as Opts; };
const send = (o: Opts) => { const said: string[] = [], s = { controller: { abort: () => said.push('stopped') }, cancel: () => said.push('can be sent again') }; o.onSubmit!(s); return said; };
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('a form whose answer never comes', () => {
  it('is stopped after 15 seconds, can be sent again, and the page is told once', () => {
    const none = vi.fn(), said = send(make({ onNoAnswer: none }));
    vi.advanceTimersByTime(14_999); expect([said, none.mock.calls.length]).toEqual([[], 0]);
    vi.advanceTimersByTime(1); expect([said, none.mock.calls.length]).toEqual([['stopped', 'can be sent again'], 1]);
    vi.advanceTimersByTime(60_000); expect(none).toHaveBeenCalledTimes(1);
  });
  it.each(['an answer came', 'he left the page', 'it failed at once'])('nothing is said later when %s', (how) => {
    const none = vi.fn(), o = make({ onNoAnswer: none }), said = send(o);
    if (how === 'an answer came') o.onResult!(); else if (how === 'he left the page') f.gone(); else o.onError!();
    const at = how === 'it failed at once' ? 1 : 0; expect(none).toHaveBeenCalledTimes(at);
    vi.advanceTimersByTime(60_000); expect([said, none.mock.calls.length]).toEqual([[], at]);
  });
  it('sent again: the 15 seconds count from the second send', () => {
    const none = vi.fn(), o = make({ onNoAnswer: none }), first = send(o); vi.advanceTimersByTime(10_000); const second = send(o);
    vi.advanceTimersByTime(14_999); expect(none).not.toHaveBeenCalled(); vi.advanceTimersByTime(1); expect([first, second.length, none.mock.calls.length]).toEqual([[], 2, 1]);
  });
});
it('the library marks a slow form later than our own limit: one it has marked can not be sent again', () => { expect(make({ onNoAnswer: () => {} }).timeoutMs).toBeGreaterThan(15_000); });
it('works without JavaScript, never sends twice, keeps what he typed, and gives no leave-page warning', () => {
  expect(make({ onNoAnswer: () => {} })).toMatchObject({ dataType: 'form', resetForm: false, multipleSubmits: 'prevent', delayMs: 300, taintedMessage: null, applyAction: 'never' });
});
it('a page that says nothing itself keeps the library\'s own handling, and "done" is said only for a form that was accepted', () => {
  const plain = make(); expect(Object.keys(plain)).not.toEqual(expect.arrayContaining(['onSubmit'])); expect(plain.applyAction).toBeUndefined(); plain.onUpdated({ form: { valid: true } });
  const done = vi.fn(), o = make({ onDone: done }); o.onUpdated({ form: { valid: false } }); expect(done).not.toHaveBeenCalled(); o.onUpdated({ form: { valid: true } }); expect(done).toHaveBeenCalledTimes(1);
});
