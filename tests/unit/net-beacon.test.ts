import { describe, it, expect, vi, beforeEach } from 'vitest';

/** Block M, O6: the one address a phone tells, without a word about whose it is, that help failed or is stuck on it. */
const db = vi.hoisted(() => ({ query: vi.fn(async (_sql: string, _p: unknown[]) => ({ rows: [] })), storeConfigured: vi.fn((_s: string) => true), getPool: vi.fn() }));
const rate = vi.hoisted(() => ({ limited: vi.fn(async (..._a: unknown[]) => false), limitedHere: vi.fn((..._a: unknown[]) => false) }));
vi.mock('$lib/server/db', () => db);
vi.mock('$lib/server/ratelimit', () => rate);
const { POST } = await import('../../src/routes/api/telemetry/net/+server');
const send = async (body: string) => {
  const r = await (POST as unknown as (e: unknown) => Promise<Response>)({ request: new Request('https://mcsa.test/api/telemetry/net', { method: 'POST', body }), getClientAddress: () => '198.51.100.7' });
  return [r.status, await r.json()];
};
beforeEach(() => { vi.clearAllMocks(); db.getPool.mockReturnValue({ query: db.query }); db.storeConfigured.mockReturnValue(true); rate.limited.mockResolvedValue(false); rate.limitedHere.mockReturnValue(false); });

describe('the content-free net-health line', () => {
  it.each(['sw_install_failed', 'help_fetch_failed', 'help_refresh_failed'])('%s: stored in the analytics store with the kind of phone and nothing else, never the address', async (event) => {
    expect(await send(JSON.stringify({ event, deviceClass: 'ios' }))).toEqual([200, { ok: true }]);
    expect([db.storeConfigured.mock.calls[0], db.getPool.mock.calls[0]]).toEqual([['analytics'], ['analytics']]);
    expect(db.query.mock.calls[0][0]).toBe("INSERT INTO analytics.events (event, props, source) VALUES ($1, $2, 'sw-beacon')");
    expect(db.query.mock.calls[0][1]).toEqual([event, JSON.stringify({ deviceClass: 'ios' })]);
    expect(rate.limited).toHaveBeenCalledWith('beacon:198.51.100.7', 30, 10 * 60 * 1000);
  });
  it('a stuck help request comes from the open page, and is stored as that', async () => {
    expect(await send(JSON.stringify({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket: '2h' }))).toEqual([200, { ok: true }]);
    expect(rate.limitedHere.mock.calls, 'failed refreshes from the same address never use up its count').toEqual([['beacon:stuck:198.51.100.7', 30, 10 * 60 * 1000]]);
    expect(rate.limited, 'the shared count writes down the second it came').not.toHaveBeenCalled();
    expect(db.query.mock.calls[0][1]).toEqual(['help_queue_stuck', JSON.stringify({ deviceClass: 'android', ageBucket: '2h' })]);
    expect(db.query.mock.calls[0][0]).toMatch(/^INSERT INTO analytics\.events \(id, event, props, source, at, captured_at\) OVERRIDING SYSTEM VALUE VALUES \(-1 - floor\(random\(\) \* 9e15\)::bigint, \$1, \$2, 'page-beacon', date_bin\('15 minutes', now\(\), 'epoch'\), date_bin\('15 minutes', now\(\), 'epoch'\)\)$/);
  });
  it('not JSON, or not one of ours: refused, nothing stored', async () => {
    for (const b of ['nope', '{}', JSON.stringify({ event: 'sw_install_failed', deviceClass: 'ios', handle: 'x' })]) expect(await send(b)).toEqual([400, { ok: false }]);
    expect(db.query).not.toHaveBeenCalled();
  });
  it('no analytics store: said, nothing tried', async () => {
    db.storeConfigured.mockReturnValue(false);
    expect(await send(JSON.stringify({ event: 'help_fetch_failed', deviceClass: 'other' }))).toEqual([503, { ok: false }]);
    expect(db.query).not.toHaveBeenCalled();
  });
  it('too many from one address: not stored, and the phone is told, so it can say it later', async () => {
    rate.limitedHere.mockReturnValue(true);
    expect(await send(JSON.stringify({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket: '5m' }))).toEqual([200, { ok: true, dropped: true }]);
    expect(db.query).not.toHaveBeenCalled();
  });
});
