import { afterEach, beforeEach, expect, it, vi } from 'vitest';
/** What the waiting page and the log-out panel say about a request for a person that he said "No, delete it" to, while the phone has not deleted it yet. */
const f = vi.hoisted(() => ({ kinds: vi.fn(), ages: vi.fn(), hint: vi.fn(), rows: vi.fn(), here: vi.fn() }));
vi.mock('../../src/lib/offline-queue.js', () => ({ keptByPath: f.kinds, keptHelpAges: f.ages, signedInHint: f.hint }));
vi.mock('../../src/lib/message-store', () => ({ rows: f.rows, onPhone: f.here, sendWaiting: vi.fn() }));
vi.mock('../../src/lib/post-store', () => ({ sendAll: vi.fn() }));
vi.mock('../../src/lib/journal-store.js', () => ({ listEntries: async () => ({ entries: [], unreadable: 0 }) }));
vi.mock('../../src/lib/goals-store.js', () => ({ loadGoals: async () => ({ goals: [], unreadable: 0 }) }));
vi.mock('../../src/lib/LogOutPanel.svelte', () => ({ default: {} }));
const HELP = '/api/crisis/tickets';
beforeEach(() => {
  const kv = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => { kv.set(k, v); }, removeItem: (k: string) => { kv.delete(k); } });
  f.kinds.mockResolvedValue({ [HELP]: 1 }); f.ages.mockResolvedValue([{ ref: 'r1', ageSeconds: 9 }]); f.hint.mockResolvedValue(true); f.rows.mockResolvedValue([]); f.here.mockResolvedValue({ who: 'made_up_man' });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const no = async (...refs: string[]) => { const { noteNo } = await import('../../src/lib/said-no.js'); refs.forEach(noteNo); };
const both = async () => { const { look } = await import('../../src/lib/waiting-list'), { goes } = await import('../../src/lib/log-out'); const w = await look(), g = await goes('made_up_man'); return { rows: w.items.map((i) => [i.what, i.help ?? false, i.held ?? false, i.href]), asked: g?.asked, unsent: g?.unsent }; };

it('one still to go is a request for a person, with the way to the numbers', async () => { expect(await both()).toEqual({ rows: [['Your request for a person', true, false, '/?screen=home']], asked: true, unsent: 1 }); });
it('the only one is one he said no to: listed as that, with nothing to press to send it, and log-out does not say that it may not have gone', async () => {
  await no('r1'); expect(await both()).toEqual({ rows: [['A request for a person that you said no to', false, true, '']], asked: false, unsent: 0 });
});
it('one he said no to and one still to go: the one that matters is named', async () => { await no('r1'); f.ages.mockResolvedValue([{ ref: 'r1', ageSeconds: 9 }, { ref: 'r2', ageSeconds: 9 }]); f.kinds.mockResolvedValue({ [HELP]: 2, '/api/checkin': 1 }); expect(await both()).toMatchObject({ asked: true, unsent: 2 }); f.kinds.mockResolvedValue({ [HELP]: 2 }); expect(await both()).toMatchObject({ rows: [['Your request for a person', true, false, '/?screen=home']], asked: true, unsent: 1 }); });
it('the phone can\'t say which it is: it counts as still to go', async () => { await no('r1'); f.ages.mockRejectedValue(new Error('x')); expect(await both()).toMatchObject({ asked: true, unsent: 1, rows: [['Your request for a person', true, false, '/?screen=home']] }); });
it('nothing kept: nothing said', async () => { f.kinds.mockResolvedValue({}); f.ages.mockResolvedValue([]); expect(await both()).toEqual({ rows: [], asked: false, unsent: 0 }); });
