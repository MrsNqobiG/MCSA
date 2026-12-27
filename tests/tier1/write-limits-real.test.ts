import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import triage from '../../config/triage.v0.json';

/** L806: with the real limits. Joining and the avatar wait; leaving, consent and a check-in never do. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 write-limits SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('too many writes wait, but nothing a help request can be behind (L806, Tier 1)', () => {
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

  it('consent and check-ins are never refused, however many: a help request can be waiting behind any of them', async () => {
    const seen = new Set<number>();
    for (let i = 0; i < 70; i++) {
      seen.add((await call('consent', { purpose: i % 2 ? 'research' : 'app_experience', granted: i % 4 < 2 })).status);
      seen.add((await call('checkin', { moodId: 'good' })).status);
    }
    seen.add((await call('consent', { purpose: 'crisis_features', granted: true })).status);
    seen.add((await call('checkin', { moodId: triage.checkinEscalates[0], clientRef: randomUUID() })).status);
    expect([...seen]).toEqual([200]);
    expect((await owner.query(`SELECT source FROM clinical.crisis_tickets WHERE raised_by = $1`, [me.accountId])).rows, 'the mood that asks for help raised exactly one request').toEqual([{ source: 'checkin' }]);
    expect((await owner.query(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me.accountId])).rows[0].n).toBe(71);
    await owner.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [me.accountId]);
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
