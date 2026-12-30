import { describe, it, expect, vi } from 'vitest';

/** What his phone is told about a check-in: only a 200 lets it forget the kept copy; a 503 keeps it (L942). */
const f = vi.hoisted(() => ({ store: vi.fn() }));
vi.mock('$lib/server/checkin', () => ({ storeCheckin: f.store }));
const post = async (body: object, session: object | null = { accountId: 'me', handle: 'made_up' }) => { const r = await (await import('../../src/routes/api/checkin/+server')).POST({ locals: { session }, request: new Request('https://mcsa.test/api/checkin', { method: 'POST', body: JSON.stringify(body) }) } as never) as Response; return [r.status, await r.json()]; };

describe('the answer to a check-in', () => {
  it.each([[{ ok: true }, 200], [{ ok: false, reason: 'request_kept' }, 503], [{ ok: false, reason: 'consent_required' }, 403], [{ ok: false, reason: 'bad_mood' }, 400]] as const)('%j is said as %i', async (said, status) => {
    f.store.mockResolvedValue(said); expect(await post({ moodId: 'heavy' })).toEqual([status, said]);
  });
  it('signed out, not a check-in, or another man\'s: nothing is stored', async () => {
    f.store.mockReset(); expect(await post({ moodId: 'heavy' }, null)).toEqual([401, { ok: false, reason: 'signed_out' }]);
    expect(await post({})).toEqual([400, { ok: false }]); expect((await post({ moodId: 'heavy', queuedBy: 'somebody_else' }))[0]).toBe(409); expect(f.store).not.toHaveBeenCalled();
  });
});
