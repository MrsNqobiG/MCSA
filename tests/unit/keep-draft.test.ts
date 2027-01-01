import { describe, it, expect, vi, beforeEach } from 'vitest';

/** L1700: before MCSA opens again, the phone must hold the draft that is on this screen: its words, and where and for whom they are. */
const phone: { rows: { id: number; value: Record<string, unknown> }[] } = { rows: [] };
vi.mock('../../src/lib/message-store', () => ({
  change: (f: () => unknown) => Promise.resolve().then(f), rows: () => Promise.resolve(phone.rows), onPhone: () => Promise.resolve({ who: 'thabo' }),
  put: (_: unknown, value: Record<string, unknown>) => { phone.rows = [{ id: 1, value }]; }, drop: () => {}, later: () => Promise.resolve(), mayKeep: () => {}, mend: () => {}, onlyFor: () => {}, sendLater: () => {}, sending: () => {}, setLater: () => {}, settle: () => Promise.resolve()
}));
vi.mock('../../src/lib/recovered-client', () => ({ send: () => {} }));
const home = () => { const state: Record<string, unknown> = { text: 'half', roomPick: 'father', visibility: 'Room', posts: [] }; return { state, setState: (x: unknown) => { Object.assign(state, typeof x === 'function' ? x(state) : x); } } as never; };

describe('keepDraft', () => {
  let open: typeof import('../../src/lib/post-store').open, keepDraft: typeof import('../../src/lib/post-store').keepDraft;
  beforeEach(async () => { phone.rows = []; vi.resetModules(); ({ open, keepDraft } = await import('../../src/lib/post-store')); });
  it('the draft is on the phone as it is on the screen', async () => {
    const h = home();
    await open((() => {}) as never, h, 'thabo', () => false).catch(() => {});
    expect(await keepDraft(h, 'thabo')).toBe(true);
    expect(await keepDraft(h, 'thabo'), 'asked again, nothing changed').toBe(true);
  });
  it.each([['room', 'money'], ['visibility', 'Public'], ['closed', true], ['rally', true], ['who', 'sipho'], ['text', 'other']])('another tab has put there the same draft with another %s: not kept', async (field, other) => {
    const h = home();
    await open((() => {}) as never, h, 'thabo', () => false).catch(() => {});
    expect(await keepDraft(h, 'thabo')).toBe(true);
    phone.rows[0].value = { ...phone.rows[0].value, [field]: other };
    expect(await keepDraft(h, 'thabo')).toBe(false);
  });
});
