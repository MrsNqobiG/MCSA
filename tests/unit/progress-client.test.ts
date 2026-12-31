import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/lib/goals-store.js', () => ({ loadGoals: vi.fn() }));
import { loadGoals } from '../../src/lib/goals-store.js';
import { combine, loadMine, longDay } from '../../src/lib/progress-client';

/** F3: his Plans stay on the phone, so the phone puts their steps together with what the server knows. */
const server = { days: ['2026-12-14', '2026-12-21'], weekStart: '2026-12-21', backedThisWeek: 2, milestones: [{ kind: 'first-shoutout', reachedOn: '2026-12-14' }, { kind: 'dropped-later', reachedOn: '2026-12-01' }] };
const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch;

describe('his progress on this phone', () => {
  it('the total is the server\'s alone, so losing a Plan or a phone never lowers it; Plan-only days are counted apart, once each', () => {
    const r = combine(server, ['2026-12-22', '2026-12-22', '2026-12-21', '2026-12-10']);
    expect([r.days, r.planDays]).toEqual([server.days, 2]);
    expect(combine(server, []).days).toEqual(r.days);
    expect(r.week).toEqual({ days: 2, backed: 2, steps: 3 });
    expect(r.milestones.map((m) => [m.id, m.on])).toEqual([['first-shoutout', '2026-12-14'], ['first-plan-step', '2026-12-10']]);
  });
  it('with no Plan steps there is no Plan milestone', () => {
    expect(combine(server, []).milestones.map((m) => m.id)).toEqual(['first-shoutout']);
  });
  it('says when his Plans could not be read, and counts only the steps he did', async () => {
    const log = [{ day: '2026-12-22', outcome: 'done' }, { day: '2026-12-23', outcome: 'not_today' }];
    vi.mocked(loadGoals).mockResolvedValueOnce({ goals: [{ goal: { log } }], unreadable: 0 } as never);
    expect(await loadMine(answer(200, { ok: true, progress: server }))).toMatchObject({ state: 'ok', plansUnread: false, week: { steps: 1 } });
    vi.mocked(loadGoals).mockRejectedValueOnce(new Error('no store'));
    expect(await loadMine(answer(200, { ok: true, progress: server }))).toMatchObject({ state: 'ok', plansUnread: true, week: { days: 1 } });
  });
  it('signed out, a server error and a strange answer are never shown as an empty week', async () => {
    vi.mocked(loadGoals).mockResolvedValue({ goals: [], unreadable: 0 } as never);
    expect((await loadMine(answer(401, { ok: false }))).state).toBe('signed_out');
    expect((await loadMine(answer(500, {}))).state).toBe('error');
    expect((await loadMine(answer(200, { ok: true }))).state).toBe('error');
  });
  it('F331: a phone slow to answer: the server\'s part comes at once, once, and the whole after it', async () => {
    let answers = (_: unknown) => {}; vi.mocked(loadGoals).mockReturnValueOnce(new Promise((ok) => { answers = ok; }) as never);
    const early: unknown[] = [], all = loadMine(answer(200, { ok: true, progress: server }), (m) => early.push(m));
    await vi.waitFor(() => expect(early).toHaveLength(1)); expect(early[0]).toMatchObject({ state: 'ok', week: { days: 1, backed: 2, steps: 0 } });
    answers({ goals: [{ goal: { log: [{ day: '2026-12-22', outcome: 'done' }] } }], unreadable: 0 }); expect(await all).toMatchObject({ plansUnread: false, week: { days: 2, steps: 1 } }); expect(early).toHaveLength(1);
  });
  it('F331: a phone that answers in time shows one answer, not two; signed out does not wait for the phone', async () => {
    const soon = vi.fn(); vi.mocked(loadGoals).mockResolvedValueOnce({ goals: [], unreadable: 0 } as never); await loadMine(answer(200, { ok: true, progress: server }), soon); await new Promise((r) => setTimeout(r, 450)); expect(soon).not.toHaveBeenCalled();
    vi.mocked(loadGoals).mockReturnValueOnce(new Promise(() => {}) as never); expect((await loadMine(answer(401, { ok: false }), soon)).state).toBe('signed_out'); expect(soon).not.toHaveBeenCalled();
  });
  it('names a day the same whatever the phone\'s time zone', () => expect(longDay('2026-12-22')).toMatch(/Tuesday.*22.*December 2026/));
});
