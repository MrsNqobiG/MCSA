import { describe, it, expect, vi, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';

/**
 * L402 gate 8 pre-gate: the goals page's share and stop actions say exactly what happened, for every answer the store
 * can give (the store itself is proven against the database in tests/tier1/grootman-atomic.test.ts and
 * goals-privacy.test.ts). Synthetic values only.
 */
const g = vi.hoisted(() => ({ share: (async () => ({ ok: true })) as () => Promise<unknown>, stop: (async () => true) as () => Promise<boolean> }));
vi.mock('$lib/server/grootman', () => ({ shareGoal: () => g.share(), stopSharing: () => g.stop() }));

const me = { id: randomUUID(), accountId: randomUUID(), handle: 'g', role: 'member' };
const act = async (name: 'share' | 'stopShare', o: Record<string, string>, locals: Record<string, unknown> = { session: me }) => {
  const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = await ((await import('../../src/routes/goals/+page.server')).actions[name] as any)({ locals, request: new Request('http://x/goals?/' + name, { method: 'POST', body: f }) });
  return [r.status ?? 200, (r.data ?? r).message];
};
const goal = { title: 'walk', step: 'after supper', days: '2', consented: 'on' };
beforeEach(() => { g.share = async () => ({ ok: true }); g.stop = async () => true; });

describe('/goals share: every answer in its own words', () => {
  it('shared, stale, no grootman, deleting, other, and a server failure', async () => {
    const said = async (res: unknown) => { g.share = async () => res; return act('share', goal); };
    expect(await said({ ok: true, shareId: 's' })).toEqual([200, 'Shared with your grootman. He can co-sign it.']);
    expect(await said({ ok: true, shareId: 's', stale: true })).toEqual([409, 'You shared this goal with a grootman you no longer have. Stop that share below, then share it again.']);
    expect(await said({ ok: false, reason: 'no_grootman' })).toEqual([409, "You don't have a grootman set up yet. Nothing was shared."]);
    expect(await said({ ok: false, reason: 'deleting' })).toEqual([409, 'You asked us to delete your data, so nothing new is shared. Nothing was sent.']);
    expect(await said({ ok: false, reason: 'other' })).toEqual([400, 'Could not share that. Nothing was sent.']);
    g.share = async () => { throw new Error('synthetic'); };
    expect(await act('share', goal)).toEqual([503, "Sorry, our server couldn't save that. Nothing was shared."]);
  });
  it('signed out, a failed session check, and an unticked box are each refused before anything is shared', async () => {
    g.share = async () => { throw new Error('must not be called'); };
    expect((await act('share', goal, {}))[0]).toBe(401);
    expect((await act('share', goal, { sessionError: true }))[0]).toBe(503);
    expect(await act('share', { ...goal, consented: '' })).toEqual([400, 'Tick the box to share, and keep the goal under 300 characters.']);
  });
});

describe('/goals stopShare', () => {
  it('stopped, not found, a server failure, and a bad id', async () => {
    const id = randomUUID();
    expect(await act('stopShare', { shareId: id })).toEqual([200, 'Stopped sharing. The shared copy is deleted.']);
    g.stop = async () => false;
    expect(await act('stopShare', { shareId: id })).toEqual([404, 'That share was not found.']);
    g.stop = async () => { throw new Error('synthetic'); };
    expect(await act('stopShare', { shareId: id })).toEqual([503, "Sorry, our server couldn't do that. Nothing changed: it is still shared."]);
    expect(await act('stopShare', { shareId: 'nope' })).toEqual([400, 'That share is already gone.']);
    expect((await act('stopShare', { shareId: id }, {}))[0]).toBe(401);
    expect((await act('stopShare', { shareId: id }, { sessionError: true }))[0]).toBe(503);
  });
});
