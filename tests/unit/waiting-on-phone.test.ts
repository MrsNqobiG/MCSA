import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
/** F43, F42: what waits on this phone, and what a log-out takes from it: every kind, whose it is, in the order it goes, and what is said when a store gives no answer. Made-up handles only. */
const f = vi.hoisted(() => ({ kinds: vi.fn(), hint: vi.fn(), rows: vi.fn(), here: vi.fn(), all: vi.fn(), send: vi.fn(), journal: vi.fn(), goals: vi.fn() }));
vi.mock('../../src/lib/offline-queue.js', () => ({ keptByPath: f.kinds, keptHelpAges: async () => [{ ref: 'r1' }], signedInHint: f.hint }));
vi.mock('../../src/lib/message-store', () => ({ rows: f.rows, onPhone: f.here, sendWaiting: f.send }));
vi.mock('../../src/lib/post-store', () => ({ sendAll: f.all }));
vi.mock('../../src/lib/journal-store.js', () => ({ listEntries: f.journal }));
vi.mock('../../src/lib/goals-store.js', () => ({ loadGoals: f.goals }));
vi.mock('../../src/lib/LogOutPanel.svelte', () => ({ default: {} }));
const { look, sendNow } = await import('../../src/lib/waiting-list'), { goes } = await import('../../src/lib/log-out');
const HELP = '/api/crisis/tickets', HOME = '/?screen=home', never = () => new Promise<never>(() => {});
type V = Record<string, unknown> & { kind: string };
const row = (id: number, value: V) => ({ id, value: { who: 'made_up', ...value } }), lines = async () => (await look()).items.map((i) => [i.what, i.href, i.open]);
beforeEach(() => { vi.resetAllMocks(); f.kinds.mockResolvedValue({}); f.hint.mockResolvedValue(false); f.rows.mockResolvedValue([]); f.here.mockResolvedValue({ who: 'made_up' }); f.journal.mockResolvedValue({ entries: [], unreadable: 0 }); f.goals.mockResolvedValue({ goals: [], unreadable: 0 }); });
afterEach(() => { vi.useRealTimers(); });

describe('what waits', () => {
  it('what the app keeps: one is named, more are counted, and Home is where it goes from', async () => {
    const open = 'Open Home to send it'; f.kinds.mockResolvedValue({ [HELP]: 1, '/api/consent': 1, '/api/checkin': 1, '?': 1 });
    expect(await lines()).toEqual([['Your request for a person', HOME, open], ['A change to what you agreed to', HOME, open], ['A check-in', HOME, open], ['Something this phone can no longer read', HOME, open]]);
    f.kinds.mockResolvedValue({ '/api/consent': 2, '/api/checkin': 3, '?': 4 }); const w = await look(); expect(w.items.map((i) => i.what)).toEqual(['2 changes to what you agreed to', '3 check-ins', '4 things this phone can no longer read']);
    expect(w).toMatchObject({ who: 'made_up', part: false }); expect(w.items[1]).toEqual({ key: '/api/checkin', what: '3 check-ins', at: 0, no: false, href: HOME, open });
  });
  it.each([
    [{ kind: 'block', on: true, handle: 'm_1' }, 'Block m_1', '/settings/blocked', 'See who you blocked'], [{ kind: 'block', on: false, handle: 'm_1' }, 'Unblock m_1', '/settings/blocked', 'See who you blocked'],
    [{ kind: 'mute', on: true, handle: 'm_1' }, 'Mute m_1', '/settings/messages', 'See who you muted'], [{ kind: 'mute', on: false, handle: 'm_1' }, 'Unmute m_1', '/settings/messages', 'See who you muted'],
    [{ kind: 'report', about: 'dm' }, 'Your report about a message', '', ''], [{ kind: 'report', about: 'post' }, 'Your report about a post', '', ''], [{ kind: 'report', about: 'member' }, 'Your report about a man', '', ''], [{ kind: 'report', about: 'shoutout' }, 'Your report about a shoutout', '', ''],
    [{ kind: 'note' }, 'Your note to the team', '/settings/contact', 'Read it or take it back'], [{ kind: 'note', gone: true }, 'Taking back your note to the team', '/settings/contact', 'Read it or take it back'],
    [{ kind: 'post' }, 'Your post', HOME, 'Read it or take it back'], [{ kind: 'post', gone: true }, 'Taking down your post', HOME, 'Read it or take it back'],
    [{ kind: 'receipts', on: true }, 'Read receipts on', '/messages/receipts', 'See read receipts'], [{ kind: 'receipts', on: false }, 'Read receipts off', '/messages/receipts', 'See read receipts'],
    [{ kind: 'delete', handle: 'm_1', thread: 't1' }, 'Deleting a message to m_1', '/messages/t1', 'Open the conversation'], [{ kind: 'send', handle: 'm_1', thread: 't1' }, 'Your message to m_1', '/messages/t1', 'Read it or take it back']
  ])('%o', async (v, what, href, open) => { f.rows.mockResolvedValue([row(7, v as V)]); expect((await look()).items).toEqual([{ key: 'm7', what, at: 0, no: false, href, open }]); });
  it('when it was, and that MCSA said no to it, go with it; a draft is not waiting', async () => { f.rows.mockResolvedValue([row(1, { kind: 'post', at: 5, no: 'refused' }), row(2, { kind: 'note', at: 6, no: '' }), row(3, { kind: 'draft', at: 7 })]); expect((await look()).items.map((i) => [i.key, i.at, i.no])).toEqual([['m2', 6, false], ['m1', 5, true]]); });
  it('in the order it goes: the app\'s own, then blocks and reports, notes, posts, messages; the oldest first', async () => {
    f.kinds.mockResolvedValue({ '/api/checkin': 1 }); f.rows.mockResolvedValue([row(9, { kind: 'send' }), row(2, { kind: 'delete' }), row(8, { kind: 'post' }), row(3, { kind: 'note' }), row(6, { kind: 'mute' }), row(4, { kind: 'block' })]);
    expect((await look()).items.map((i) => i.key)).toEqual(['/api/checkin', 'm4', 'm6', 'm3', 'm8', 'm2', 'm9']);
  });
  it('only his own: another man\'s are never shown, and with nobody known here nothing is', async () => {
    f.rows.mockResolvedValue([row(1, { kind: 'post' }), row(2, { kind: 'post', who: 'another' })]); expect((await look()).items.map((i) => i.key)).toEqual(['m1']);
    f.kinds.mockResolvedValue({ [HELP]: 1 }); f.here.mockResolvedValue({ who: '' }); f.rows.mockResolvedValue([row(1, { kind: 'post', who: '' })]); expect(await look()).toEqual({ items: [], who: '', part: false });
    f.hint.mockResolvedValue(true); expect((await look()).items.map((i) => i.key), 'somebody is known, not who').toEqual([HELP]); f.here.mockResolvedValue(null); expect((await look()).who).toBe('');
  });
  it('a store that fails, or never answers: what the other one has is listed, and it is said that this may not be all', async () => {
    f.kinds.mockResolvedValue({ '/api/checkin': 1 }); f.hint.mockResolvedValue(true); f.rows.mockRejectedValue(new Error('x')); expect(await look()).toMatchObject({ items: [{ key: '/api/checkin' }], who: '', part: true });
    f.rows.mockResolvedValue([row(1, { kind: 'post' })]); f.kinds.mockRejectedValue(new Error('x')); expect(await look()).toMatchObject({ items: [{ key: 'm1' }], part: true });
    vi.useFakeTimers(); f.kinds.mockImplementation(never); let done = false; const w = look().then((r) => { done = true; return r; }); await vi.advanceTimersByTimeAsync(2999); expect(done).toBe(false); await vi.advanceTimersByTimeAsync(1); expect(await w).toMatchObject({ items: [{ key: 'm1' }], part: true });
  });
  it('send it now: posts first, then the rest, and why it stopped is handed back even when the posts failed', async () => { const net = vi.fn(); f.send.mockResolvedValue({ why: 'offline' }); f.all.mockRejectedValue(new Error('x')); expect(await sendNow(net as never, 'made_up')).toBe('offline'); expect(f.all.mock.calls).toEqual([[net]]); expect(f.send.mock.calls).toEqual([[net, 'made_up']]); });
});

describe('what a log-out takes', () => {
  const eight = ['send', 'delete', 'receipts', 'block', 'mute', 'report', 'note', 'post'].map((kind, i) => row(i, { kind }));
  it('his journal and goals, the ones that can\'t be read too, and everything of his that is still to go', async () => {
    f.journal.mockResolvedValue({ entries: [1, 2, 3], unreadable: 1 }); f.goals.mockResolvedValue({ goals: [1, 2], unreadable: 1 }); f.kinds.mockResolvedValue({ '/api/checkin': 2, '/api/consent': 1 }); f.rows.mockResolvedValue(eight);
    expect(await goes('Made_Up')).toEqual({ journal: 4, goals: 3, unsent: 11, asked: false });
  });
  it.each(eight.map((r) => [r.value.kind, r] as const))('%s counts', async (_, r) => { f.rows.mockResolvedValue([r]); expect((await goes('made_up'))?.unsent).toBe(1); });
  it('not counted: a draft, what MCSA has refused, another man\'s, and one that is nobody\'s', async () => { f.rows.mockResolvedValue([row(1, { kind: 'draft' }), row(2, { kind: 'post', no: 'refused' }), row(3, { kind: 'post', who: 'another' }), { id: 4, value: { kind: 'post' } }]); expect((await goes('made_up'))?.unsent).toBe(0); f.rows.mockResolvedValue([row(5, { kind: 'post', no: '' })]); expect((await goes('made_up'))?.unsent).toBe(1); });
  it('the app doesn\'t know who (opened with no signal): the name on the phone counts; the app\'s own comes first', async () => { f.rows.mockResolvedValue([row(1, { kind: 'post' })]); expect((await goes(''))?.unsent).toBe(1); expect((await goes('another'))?.unsent).toBe(0); f.here.mockResolvedValue(null); expect((await goes(''))?.unsent).toBe(0); expect((await goes('made_up'))?.unsent).toBe(1); });
  it('any one of the four gives no answer: he is not told a number', async () => { for (const one of [f.journal, f.goals, f.kinds, f.rows]) { one.mockRejectedValueOnce(new Error('x')); expect(await goes('made_up')).toBeNull(); } vi.useFakeTimers(); f.journal.mockImplementation(never); const g = goes('made_up'); await vi.advanceTimersByTimeAsync(3000); expect(await g).toBeNull(); });
  it('only the request for a person sets that he asked for one', async () => { f.kinds.mockResolvedValue({ [HELP]: 1 }); expect(await goes('made_up')).toMatchObject({ asked: true, unsent: 1 }); });
});
