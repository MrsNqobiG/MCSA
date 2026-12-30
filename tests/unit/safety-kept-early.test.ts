import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * G81 (F30): he reports, blocks or mutes with no signal while this page is still finding out whose phone it is. The wait has
 * a limit, and nothing is ever kept for the wrong man. The store here is a plain list; the real one is in protect-offline.spec.ts.
 */
type Row = { id: number; value: Record<string, unknown> };
const MARK = 'mcsa.journal.mark.v1'; // the real store makes it too, on its first write
let kept: Row[], next: number, naming: (stands?: () => boolean) => Promise<void>;
vi.mock('../../src/lib/private-store.js', () => ({
  belongsTo: (_who: string, stands: () => boolean) => naming(stands),
  nobodyYet: () => false,
  inTurn: (() => { const line = new Map<string, Promise<unknown>>(); return (name: string, job: () => Promise<unknown>) => { const now = (line.get(name) ?? Promise.resolve()).then(job); line.set(name, now.catch(() => {})); return now; }; })(),
  privateStore: () => ({
    list: async () => ({ records: kept.map((r) => ({ ...r })), unreadable: 0 }),
    add: async (value: Row['value']) => { if (!localStorage.getItem(MARK)) localStorage.setItem(MARK, 'made by the store'); kept.push({ id: ++next, value }); return next; },
    update: async (id: number, to: (v: Row['value']) => Row['value']) => { const r = kept.find((x) => x.id === id); if (!r) throw new Error('gone'); r.value = to(r.value); },
    remove: async (id: number) => { kept = kept.filter((r) => r.id !== id); },
    wipe: async () => { kept = []; return true; }
  })
}));

const offline = (async () => { throw new TypeError('no signal'); }) as unknown as typeof fetch;
const his = (who: string) => [
  { kind: 'report', who, at: 1, about: 'post', ref: 'p1', roomId: 'father', reason: null },
  { kind: 'block', who, at: 1, handle: 'loud', on: true },
  { kind: 'mute', who, at: 1, handle: 'loud', on: true }
] as const;
const safeOnes = () => kept.filter((r) => ['report', 'block', 'mute'].includes(String(r.value.kind)));

describe('what keeps him safe, in the first moments', () => {
  beforeEach(() => {
    vi.resetModules(); vi.useFakeTimers();
    kept = []; next = 0; naming = async () => {};
    const box = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } });
    vi.stubGlobal('dispatchEvent', () => true);
  });

  for (const i of [0, 1, 2]) it(`${his('me')[i].kind}: kept once the phone knows whose it is`, async () => {
    const m = await import('../../src/lib/message-store');
    let known = () => {}; naming = () => new Promise((ok) => { known = ok; });
    void m.onlyFor('me', m.mark());
    const done = m.actSafe(offline, his('me')[i]);
    await vi.advanceTimersByTimeAsync(1500);
    known();
    await vi.advanceTimersByTimeAsync(0);
    expect((await done).state).toBe('waits');
    expect(safeOnes()).toHaveLength(1);
  });

  // G94: this used to expect "we can't say" after a wait. The server has named him, so there is nothing to wait for.
  for (const i of [0, 1, 2]) it(`${his('me')[i].kind}: sorting his other stores never ends: it is kept at once all the same`, async () => {
    const m = await import('../../src/lib/message-store');
    naming = () => new Promise(() => {});
    void m.onlyFor('me', m.mark());
    let said = ''; void m.actSafe(offline, his('me')[i]).then((r) => { said = r.state; });
    await vi.advanceTimersByTimeAsync(100);
    expect(said).toBe('waits');
    expect(safeOnes()).toHaveLength(1);
  });

  for (const i of [0, 1, 2]) it(`${his('me')[i].kind}: the server names another man: nothing is kept for the first, during the wait or after it`, async () => {
    const m = await import('../../src/lib/message-store');
    let known = () => {}; naming = () => new Promise((ok) => { known = ok; });
    void m.onlyFor('other', m.mark());
    const done = m.actSafe(offline, his('me')[i]);
    known();
    await vi.advanceTimersByTimeAsync(3000);
    expect((await done).state).toBe('unkept');
    expect((await m.actSafe(offline, his('me')[i])).state).toBe('unkept');
    expect(safeOnes()).toHaveLength(0);
  });

  it('he logged out: nothing is kept, also when the look for his name had started before', async () => {
    const m = await import('../../src/lib/message-store');
    let known = () => {}; naming = () => new Promise((ok) => { known = ok; });
    void m.onlyFor('me', m.mark());
    const done = m.actSafe(offline, his('me')[0]);
    localStorage.removeItem(MARK);
    known();
    await vi.advanceTimersByTimeAsync(3000);
    expect((await done).state).toBe('unkept');
    expect(safeOnes()).toHaveLength(0);
  });

  it('F281: an answer from before a log-out names nobody and takes nothing away from the man who is here now', async () => {
    const m = await import('../../src/lib/message-store'), named: (() => boolean)[] = [];
    naming = async (stands) => { named.push(stands!); };
    const before = m.mark(); localStorage.removeItem(MARK); m.mark(); // he left; somebody else is here
    kept = [{ id: 1, value: his('the next man')[1] as unknown as Row['value'] }];
    await m.onlyFor('me', before);
    expect(named.map((stands) => stands())).toEqual([false]); expect(safeOnes()).toHaveLength(1);
    await m.onlyFor('the next man', m.mark());
    expect(named.at(-1)!()).toBe(true); expect(safeOnes()).toHaveLength(1);
    vi.stubGlobal('document', { cookie: '' }); localStorage.setItem('mcsa.out.v1', 'o'); expect(named.at(-1)!(), 'MCSA has not ended his sign-in: it still says his name').toBe(false);
  });

  it('a phone that knows him already keeps it at once', async () => {
    const m = await import('../../src/lib/message-store');
    await m.onlyFor('me', m.mark());
    naming = () => new Promise(() => {});
    void m.onlyFor('Me', m.mark());
    const r = m.actSafe(offline, his('me')[0]);
    await vi.advanceTimersByTimeAsync(0);
    expect((await r).state).toBe('waits');
  });

  for (const [what, name, ms, state, left] of [['kept once the phone knows whose it is', 'me', 1500, 'waits', 1], ['kept when that takes too long to wait for', 'me', 9000, 'waits', 1], ['never kept for him when the server names another man', 'other', 1500, 'unkept', 0]] as const) it(`a message: ${what}`, async () => {
    const m = await import('../../src/lib/message-store');
    naming = () => new Promise((ok) => { setTimeout(ok, ms); });
    void m.onlyFor(name, m.mark());
    let said = ''; void m.act(offline, { kind: 'send', who: 'me', thread: 't1', handle: 'bro', at: 1, ref: 'r1', body: 'words' }).then((r) => { said = r.state; });
    await vi.advanceTimersByTimeAsync(3000);
    expect(said).toBe(state);
    expect(kept.filter((r) => r.value.kind === 'send')).toHaveLength(left);
  });

  it('this page starts after a log-out in another tab, with an answer asked for before it: nothing is kept', async () => {
    localStorage.setItem(MARK, 'the next man’s');
    const m = await import('../../src/lib/message-store');
    await m.onlyFor('me', 'a mark from before the log-out');
    const done = m.actSafe(offline, his('me')[0]); await vi.advanceTimersByTimeAsync(3000); // F77: it waits a moment for a newer answer first
    expect((await done).state).toBe('unkept');
    expect(safeOnes()).toHaveLength(0);
  });

  it('named again while another man is being named: nothing is kept for the first', async () => {
    const m = await import('../../src/lib/message-store');
    const at = m.mark(); await m.onlyFor('me', at);
    naming = () => new Promise(() => {}); void m.onlyFor('other', at);
    const done = m.actSafe(offline, his('me')[0]);
    await vi.advanceTimersByTimeAsync(3000);
    expect((await done).state).toBe('unkept');
    expect(safeOnes()).toHaveLength(0);
  });
});
