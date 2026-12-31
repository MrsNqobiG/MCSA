import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L821 (operator 8 Dec, relayed: DATA_MODE=synthetic "Add it"): while the deployment holds synthetic data only (POPIA s72
 * lawyer gate), sign-up is CLOSED, at the route and again inside signUp(). Help is
 * never closed: no crisis, help or ticket path reads DATA_MODE. No database: the gate answers before any store is touched.
 */
const signUpSpy = vi.fn(async () => ({ ok: true as const, sessionId: 's', handle: 'h', recoveryCodes: [] as string[] }));
const limited = vi.fn(async () => false);
vi.mock('$lib/server/ratelimit', () => ({ limited: () => limited() }));
vi.mock('$lib/server/db', () => ({ storeConfigured: () => true, getPool: () => { throw new Error('no store may be touched while sign-up is closed'); } }));
vi.mock('$lib/server/http', () => ({ setSessionCookie: () => {} }));
vi.mock('$lib/server/flood', () => ({ floodMark: async () => null }));
vi.mock('$lib/server/triage', () => ({ raiseTicket: async () => ({ ticketId: 't', tier: 1, broadcast: false }) }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: async () => ({ ok: true, raisedBy: null }) }));
vi.mock('$lib/server/queued-by', () => ({ queuedByMismatch: () => false, NOT_YOURS: {} }));
vi.mock('$lib/server/alert-outbox', () => ({ requestTick: () => {} }));

const req = (body: unknown) => new Request('http://x/', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
const good = { handle: 'synthetic1', passphrase: 'long-enough-pass', acks: [true, true, true], consents: [false, false, false, false] };
const ip = () => '198.51.100.7';
const saved = process.env.DATA_MODE;
afterEach(() => { if (saved === undefined) delete process.env.DATA_MODE; else process.env.DATA_MODE = saved; vi.resetModules(); });
beforeEach(() => { signUpSpy.mockClear(); limited.mockClear(); });

describe('DATA_MODE sign-up gate (L821)', () => {
  it('signupClosed: unset or "live" is open; "synthetic" and any other value (a typo) are closed', async () => {
    const { signupClosed } = await import('../../src/lib/server/data-mode');
    for (const [v, closed] of [[undefined, false], ['live', false], ['synthetic', true], ['synthetc', true], ['', true]] as const) {
      if (v === undefined) delete process.env.DATA_MODE; else process.env.DATA_MODE = v;
      expect(signupClosed(), String(v)).toBe(closed);
    }
  });

  it('the sign-up route answers 403 signup_closed with the help pointer, before parsing, limiting or creating anything', async () => {
    process.env.DATA_MODE = 'synthetic';
    vi.doMock('$lib/server/identity', () => ({ signUp: signUpSpy }));
    const { POST } = await import('../../src/routes/api/auth/signup/+server');
    const r = await POST({ request: req(good), cookies: { get: () => undefined }, getClientAddress: ip } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ ok: false, reason: 'signup_closed', helpUrl: '/help' });
    expect(signUpSpy).not.toHaveBeenCalled();
    expect(limited).not.toHaveBeenCalled();
  });

  it('signUp() itself refuses too (defence in depth), before hashing or any store', async () => {
    process.env.DATA_MODE = 'synthetic';
    vi.doUnmock('$lib/server/identity');
    const { signUp } = await import('../../src/lib/server/identity');
    expect(await signUp({ ...good, role: 'member' })).toEqual({ ok: false, reason: 'signup_closed' });
  });

  it('with DATA_MODE unset, sign-up is open as before', async () => {
    delete process.env.DATA_MODE;
    vi.doMock('$lib/server/identity', () => ({ signUp: signUpSpy }));
    const { POST } = await import('../../src/routes/api/auth/signup/+server');
    const r = await POST({ request: req(good), cookies: { get: () => undefined }, getClientAddress: ip } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(200);
    expect(signUpSpy).toHaveBeenCalledTimes(1);
  });

  it('help is never closed: a crisis ticket is accepted while DATA_MODE=synthetic', async () => {
    process.env.DATA_MODE = 'synthetic';
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
    const r = await POST({ request: req({ source: 'help', hint: 'not_safe' }), locals: {}, getClientAddress: ip } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(200);
    expect((await r.json()).ok).toBe(true);
  });

  it('only the sign-up route and signUp() read DATA_MODE: no help, crisis, ticket or service-worker file does', () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|js|svelte)$/.test(e.name) && /\bDATA_MODE\b|\/data-mode['"]|signupClosed/.test(fs.readFileSync(p, 'utf8'))) hits.push(p.split(path.sep).join('/'));
      }
    };
    walk('src');
    expect(hits.sort()).toEqual(['src/lib/server/data-mode.ts', 'src/lib/server/identity.ts', 'src/routes/api/auth/signup/+server.ts']);
  });
});
