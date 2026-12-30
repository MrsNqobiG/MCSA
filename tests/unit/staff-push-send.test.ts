import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import cfg from '../../config/alerting.v0.json';

/** SG4, L951: one line to one staff phone: what is sent, what counts as accepted, and when a push service that keeps failing is left alone. */
const f = vi.hoisted(() => ({ query: vi.fn(), details: vi.fn(), sub: { endpoint: '', keys: { p256dh: 'p', auth: 'a' } } }));
vi.mock('$lib/server/db', () => ({ getPool: () => ({ query: f.query }) })); vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: f.query }) }));
vi.mock('../../src/lib/server/crypto', () => ({ decryptField: () => JSON.stringify(f.sub), encryptField: () => Buffer.from('') }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: vi.fn() }));
vi.mock('web-push', () => ({ generateRequestDetails: f.details }));
const { pushTo, _resetBreakers } = await import('../../src/lib/server/staff-push');
const HOST = cfg.pushHosts.find((h) => !h.startsWith('*.'))!, URL_ = `https://${HOST}/x`;
let answer: () => Promise<unknown>; const call = vi.fn((..._a: unknown[]) => answer());
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-12-28T10:00:00Z'), toFake: ['Date'] }); vi.clearAllMocks(); _resetBreakers(); f.sub.endpoint = URL_;
  f.query.mockImplementation(async (sql: string) => ({ rows: sql.startsWith('SELECT') ? [{ id: 'd1', sub_enc: Buffer.from('') }] : [] }));
  f.details.mockImplementation((s: { endpoint: string }) => ({ endpoint: s.endpoint, headers: { TTL: 5, 'Content-Length': 3, Urgency: 'high' }, body: Buffer.from('abc') }));
  answer = async () => ({ status: 201, body: null }); vi.stubGlobal('fetch', call);
  for (const [k, v] of Object.entries({ ALERT_SENDER: 'push', VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv', VAPID_SUBJECT: 'https://mcsa.test' })) vi.stubEnv(k, v);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const wrote = () => f.query.mock.calls.map(([sql]) => /SET (\w+)/.exec(sql)?.[1]).filter(Boolean);
const status = (n: number) => { answer = async () => ({ status: n, body: null }); };

describe('one line to one phone', () => {
  it('is signed, kept until the next reminder, replaces only its own kind, and follows no redirect', async () => {
    const cancel = vi.fn(async () => {}); answer = async () => ({ status: 201, body: { cancel } }); expect(await pushTo('me', 'words', 'watch')).toBe(true);
    expect(f.details.mock.calls[0]).toEqual([f.sub, expect.any(String), { vapidDetails: { publicKey: 'pub', privateKey: 'priv', subject: 'https://mcsa.test' }, TTL: cfg.remindEverySeconds, urgency: 'high', topic: 'staff-watch' }]);
    expect(JSON.parse(f.details.mock.calls[0][1])).toEqual({ t: expect.any(String), b: 'words', k: 'watch' });
    expect(call.mock.calls).toEqual([[URL_, { method: 'POST', headers: { TTL: '5', Urgency: 'high' }, body: new Uint8Array(Buffer.from('abc')), redirect: 'manual', signal: expect.any(AbortSignal) }]]); expect(cancel).toHaveBeenCalledTimes(1);
    expect(wrote()).toEqual(['last_token', 'accepted_at']);
  });
  it('an ordinary alert says no kind, and every write is about that one phone, by the token it was sent', async () => {
    await pushTo('me', 'words'); const sent = JSON.parse(f.details.mock.calls[0][1]); expect(sent).toEqual({ t: expect.any(String), b: 'words' }); expect(f.details.mock.calls[0][2].topic).toBe('staff-alert');
    expect(f.query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE')).map(([, args]) => args)).toEqual([['d1', sent.t], ['d1']]);
  });
  it.each([[200, true], [299, true], [199, false], [300, false], [400, false], [500, false]])('an answer of %s: accepted is %s', async (n, ok) => { status(n); expect(await pushTo('me', 'w')).toBe(ok); expect(wrote()).toEqual(ok ? ['last_token', 'accepted_at'] : ['last_token']); });
  it.each([404, 410])('%s: that phone takes no more, and is marked', async (n) => { status(n); expect(await pushTo('me', 'w')).toBe(false); expect(wrote()).toEqual(['last_token', 'gone_at']); });
  it('the practice sender accepts without calling anybody', async () => { vi.stubEnv('ALERT_SENDER', 'fake'); vi.stubEnv('VAPID_PUBLIC_KEY', ''); expect(await pushTo('me', 'w')).toBe(true); expect(call).not.toHaveBeenCalled(); });
  it.each([['no sender', () => vi.stubEnv('ALERT_SENDER', 'none')], ['no keys', () => vi.stubEnv('VAPID_PRIVATE_KEY', '')], ['an address that is not a push service', () => { f.sub.endpoint = 'https://10.0.0.1/x'; }]])('%s: nobody is called, and it is not accepted', async (_w, set) => { set(); expect(await pushTo('me', 'w')).toBe(false); expect(call).not.toHaveBeenCalled(); });
});
describe('a push service that keeps failing', () => {
  const times = async (n: number) => { for (let i = 0; i < n; i++) await pushTo('me', 'w'); return call.mock.calls.length; };
  it.each([['no connection', () => { answer = async () => { throw new Error('x'); }; }], ['500', () => status(500)], ['too many', () => status(429)]])('%s: left alone for a while, then tried again; one more failure and it is left alone at once', async (_w, set) => {
    set(); expect(await times(cfg.breakerFailures + 2)).toBe(cfg.breakerFailures);
    vi.setSystemTime(Date.now() + cfg.breakerSeconds * 1000 - 1); expect(await times(1)).toBe(cfg.breakerFailures); vi.setSystemTime(Date.now() + 1); expect(await times(2)).toBe(cfg.breakerFailures + 1);
  });
  it.each([499, 400, 410, 201])('%s is about this phone, not the service: it is not left alone, and the count starts again', async (n) => {
    status(500); await times(cfg.breakerFailures - 1); status(n); await times(1); status(500); await times(cfg.breakerFailures - 1); expect(await times(1)).toBe(2 * cfg.breakerFailures);
  });
});
