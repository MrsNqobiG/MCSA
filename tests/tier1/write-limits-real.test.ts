import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L806: past the limit a yes and a check-in wait, a no and leaving a room still work, and the phone keeps what was refused. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 write-limits SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('too many writes wait, but never his no (L806, Tier 1)', () => {
  let me: { accountId: string; handle: string }, owner: pg.Pool;
  const call = async (path: string, body: unknown) => {
    const mod = await import(/* @vite-ignore */ `../../src/routes/api/${path}/+server.ts`) as { POST: (e: unknown) => Promise<Response> };
    const r = await mod.POST({ request: new Request('http://x/', { method: 'POST', body: JSON.stringify(body) }), locals: { session: { accountId: me.accountId, handle: me.handle, role: 'member' } } });
    return { status: r.status, body: await r.json() };
  };
  const fill = async (key: string, n: number) => { const { limited } = await import('../../src/lib/server/ratelimit'); for (let i = 0; i < n; i++) await limited(`${key}:${me.accountId}`, n, 600_000); };
  beforeAll(async () => {
    vi.resetModules(); // the real limits, not the test setting that raises them
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    const id = await import('../../src/lib/server/identity');
    const handle = 'wl_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    me = { accountId: r.accountId, handle };
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); await owner.end(); };
  });
  const answers = async () => (await owner.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'special_info_feelings' ORDER BY id`, [me.accountId])).rows.map((r) => r.granted);

  it('a yes past the limit is refused and not stored; a no is stored', async () => {
    await call('consent', { purpose: 'special_info_feelings', granted: true });
    await fill('consent-yes', 59);
    const before = await answers();
    expect(await call('consent', { purpose: 'special_info_feelings', granted: true })).toEqual({ status: 429, body: { ok: false, reason: 'rate_limited', helpUrl: '/help' } });
    expect(await answers()).toEqual(before);
    expect((await call('consent', { purpose: 'special_info_feelings', granted: false })).status).toBe(200);
    expect(await answers()).toEqual([...before, false]);
  });

  it('a check-in past the limit is not stored, and the phone keeps it', async () => {
    const { classifyAnswer } = await import('../../src/lib/server-answer.js');
    await fill('checkin', 60);
    const r = await call('checkin', { moodId: 'good' });
    expect([r.status, classifyAnswer(r.status, r.body)]).toEqual([429, 'retry']);
    expect((await owner.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [me.accountId])).rowCount).toBe(0);
  });

  it('joining waits, leaving never does', async () => {
    expect((await call('rooms/join', { roomId: 'father' })).status).toBe(200);
    await fill('room-join', 59);
    expect((await call('rooms/join', { roomId: 'father' })).status).toBe(429);
    const left = await call('rooms/leave', { roomId: 'father' });
    expect([left.status, left.body.rooms.includes('father')]).toEqual([200, false]);
  });

  it('the avatar waits too', async () => {
    await fill('avatar', 60);
    expect((await call('profile/avatar', { recipe: { 0: 1 } })).status).toBe(429);
  });
});
