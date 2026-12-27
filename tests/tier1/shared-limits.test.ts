import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import net from 'node:net';
import { randomBytes, randomUUID } from 'node:crypto';
import { storeAlwaysAnswers } from '../helpers/store-answers';

/**
 * L94 — Step-up item 4, shared rate limits with flood protection (operator 29 Oct, canonical Finding C8; ASVS L84
 * "rate limits run per process"; pre-mortem A12; plan guardrail G4). Written BEFORE the change.
 *   1. a limit holds ACROSS server processes (today each process has its own Map, so N servers allow N× the limit);
 *   2. if the shared store is slow or down, the limiter falls back to this process's own count within a small budget —
 *      it never hangs a request and never becomes "no limit at all";
 *   3. the keys are stored hashed (a handle or an address never sits in the table);
 *   4. help requests are NEVER limited: a flood of them is accepted in full, only marked for the humans as a group,
 *      and a marked Tier-1 request is still broadcast.
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 shared-limits SKIPPED: database not configured. Not closable on a skip.');

/** L750: for the tests below that need the shared store's own answer, however slow the machine */
let undoAnswers = () => {};
const storeAnswers = (m: { LIMIT_BUDGET_MS: number }) => { undoAnswers = storeAlwaysAnswers(m.LIMIT_BUDGET_MS); };
afterEach(() => { undoAnswers(); undoAnswers = () => {}; });

describe.skipIf(!HAVE_DB)('shared rate limits and flood protection (Tier 1)', () => {
  let owner: pg.Client;
  beforeAll(async () => {
    // the real limits, whatever the test runner's scale: the SvelteKit env module is mocked (it is read once, at import)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });

  it('a limit holds across two server processes (two separate module instances)', async () => {
    const key = 'test-shared:' + randomBytes(6).toString('hex');
    vi.resetModules();
    const a = await import('../../src/lib/server/ratelimit');
    storeAnswers(a);
    for (let i = 0; i < 3; i++) expect(await a.limited(key, 3, 60_000)).toBe(false);
    vi.resetModules(); // a second process: a fresh, empty in-memory map
    const b = await import('../../src/lib/server/ratelimit');
    expect(await b.limited(key, 3, 60_000)).toBe(true); // the 4th in the window, counted by the first process
  });

  it('L942: a check that fails on our side uses up no try: far more of them than he is allowed, and a real wrong one still counts', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit'), key = 'test-throws:' + randomBytes(6).toString('hex');
    storeAnswers(m);
    for (let i = 0; i < 10; i++) await expect(m.guardedAttempt(key, 3, 60_000, async () => { throw new Error('ours'); })).rejects.toThrow('ours');
    const wrong = () => m.guardedAttempt(key, 3, 60_000, async () => ({ ok: false }));
    for (let i = 0; i < 3; i++) expect((await wrong()).limited, `wrong ${i + 1}`).toBe(false);
    expect((await wrong()).limited).toBe(true);
  });

  it('the stored key is a keyed hash, never the key itself', async () => {
    const handle = 'plainhandle_' + randomBytes(4).toString('hex');
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    await m.limited('recover:' + handle, 3, 60_000);
    const rows = (await owner.query(`SELECT encode(key_hash, 'escape') AS k FROM operational.rate_buckets`)).rows;
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(String(r.k)).not.toContain(handle);
  });

  it('a stalled shared store: the limiter answers within its budget and still limits in-process', async () => {
    // a server that accepts the connection and never answers — the database "stall" (gameday scenario)
    const stall = net.createServer(() => { /* never answers */ });
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const port = (stall.address() as net.AddressInfo).port;
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const key = 'test-stall:' + randomBytes(6).toString('hex');
      const t0 = Date.now();
      expect(await m.limited(key, 2, 60_000)).toBe(false);
      expect(Date.now() - t0).toBeLessThan(500); // the budget, with margin; never the 4 s connect timeout
      expect(await m.limited(key, 2, 60_000)).toBe(false);
      expect(await m.limited(key, 2, 60_000)).toBe(true); // still limited, by this process's own count
      expect(m._poolStats().auth?.idle ?? 0).toBe(0); // proof the store really stalled: no connection was ever made
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });

  it('help requests: a flood is accepted in full and marked as a group; a marked Tier-1 request still broadcasts', async () => {
    vi.resetModules();
    const flood = await import('../../src/lib/server/flood');
    const triage = await import('../../src/lib/server/triage');
    const address = '203.0.113.' + (1 + Math.floor(Math.random() * 200)); // TEST-NET-3: never a real address
    const marks: (string | null)[] = [];
    for (let i = 0; i < 40; i++) marks.push(await flood.floodMark(address));
    expect(marks.slice(0, 5).every((m) => m === null)).toBe(true); // ordinary use carries no mark
    const marked = marks.filter(Boolean);
    expect(marked.length).toBeGreaterThan(0); // a burst is noticed…
    expect(new Set(marked).size).toBe(1); // …as ONE group for the humans
    expect(String(marked[0])).not.toContain(address); // the group id is not the address
    const r = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: randomUUID(), meta: { floodGroup: marked[0]! } });
    expect(r.broadcast).toBe(r.tier === 1); // the mark never takes a ticket out of the broadcast
    const cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    try {
      const ev = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'created'`, [r.ticketId])).rows[0];
      expect(ev.meta.floodGroup).toBe(marked[0]);
    } finally { await cl.end(); }
  });

  it('flood marking fails open: with the shared store stalled it returns at once, unmarked', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const flood = await import('../../src/lib/server/flood');
      const t0 = Date.now();
      await flood.floodMark('203.0.113.250');
      expect(Date.now() - t0).toBeLessThan(500);
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });
});

describe('the test-only limit scale (L95)', () => {
  it('production refuses to start with RATE_LIMIT_MULTIPLIER above 1 (outside CI)', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(40), RATE_LIMIT_MULTIPLIER: '10', CLINICAL_RULES_MODE: 'demo' } }));
    const node = process.env.NODE_ENV;
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const { env } = await import('../../src/lib/server/env');
      expect(() => env()).toThrow(/REFUSING TO START: RATE_LIMIT_MULTIPLIER/);
    } finally {
      vi.stubEnv('NODE_ENV', node ?? 'test');
      vi.doUnmock('$lib/server/private-env.js');
    }
  });
});

describe('limiter hardening (L98, from the L95 security review)', () => {
  beforeAll(() => { vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })); });

  it('help-path flood counting has its own connections: it can never use up the auth limiter\'s', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    await m.count('help-flood:x', 60_000, 50, 'flood');
    await m.limited('auth-x:' + randomBytes(4).toString('hex'), 5, 60_000);
    const s = m._poolStats();
    expect(s.auth).not.toBeNull();
    expect(s.flood).not.toBeNull();
    expect(s.authPool).not.toBe(s.floodPool); // two different pools
  });

  it('a stalled store never builds a queue: once its connections are busy, further counts answer locally at once', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const key = 'test-queue:' + randomBytes(4).toString('hex');
      const t0 = Date.now();
      // 40 at once (a burst): only the pool's connections plus MAX_WAITING may queue; the rest answer locally at once
      const all = Promise.all(Array.from({ length: 40 }, () => m.count(key, 60_000)));
      await new Promise((r) => setTimeout(r, 20));
      expect(m._poolStats().auth!.waiting).toBeLessThanOrEqual(m.MAX_WAITING); // bounded, never ~40 queued
      await all;
      expect(Date.now() - t0).toBeLessThan(1_000); // the whole burst within one budget, not 40 of them
      expect(m._poolStats().auth!.idle).toBe(0); // it really stalled
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });

  it('security-critical limits (MFA, recovery) are STRICTER, not looser, when the shared store does not answer', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const mfa = 'mfa:' + randomBytes(4).toString('hex');
      const results: boolean[] = [];
      for (let i = 0; i < 6; i++) results.push(await m.limited(mfa, 6, 60_000));
      expect(results.indexOf(true)).toBe(3); // the 4th attempt is refused: half the limit while this process counts alone
      const ordinary = 'post:' + randomBytes(4).toString('hex');
      const r2: boolean[] = [];
      for (let i = 0; i < 6; i++) r2.push(await m.limited(ordinary, 6, 60_000));
      expect(r2.every((x) => x === false)).toBe(true); // an ordinary limit keeps its full local count
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });
});

describe('critical limits under attack (L100, from the L99 security review)', () => {
  beforeAll(() => { vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })); });

  it('separate lanes: ordinary, unauthenticated-critical (recovery, sign-up), sign-in codes, and enrolment', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    await m.limited('post:' + randomBytes(3).toString('hex'), 5, 60_000);
    await m.limited('recover:' + randomBytes(3).toString('hex'), 3, 60_000);
    await m.limited('mfa:' + randomBytes(3).toString('hex'), 6, 60_000);
    await m.limited('passkey-enrol:' + randomBytes(3).toString('hex'), 10, 60_000);
    const s = m._poolStats();
    expect(s.authPool).toBeTruthy();
    expect(s.unauthCriticalPool).toBeTruthy();
    expect(s.signinPool).toBeTruthy(); // L102: sign-in codes apart from enrolment
    expect(s.accountPool).toBeTruthy();
    expect(new Set([s.authPool, s.unauthCriticalPool, s.signinPool, s.accountPool].filter(Boolean)).size).toBe(4);
  });

  it('a flood of recovery attempts cannot lock anyone out of the sign-in code step (no blanket fail-closed)', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const burst = Promise.all(Array.from({ length: 30 }, (_, i) => m.limited('recover:flood' + i, 3, 60_000)));
      await new Promise((r) => setTimeout(r, 20));
      // an honest expert entering his first code is NOT refused because someone else is flooding recovery
      expect(await m.limited('mfa:' + randomBytes(3).toString('hex'), 6, 60_000)).toBe(false);
      expect(await m.overLimit('mfa:' + randomBytes(3).toString('hex'), 6)).toBe(false);
      await burst;
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });
});

describe('limiter round 3 (L102, from the L100 security review)', () => {
  beforeAll(() => { vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })); });
  const withStall = async (fn: (m: typeof import('../../src/lib/server/ratelimit')) => Promise<void>) => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try { vi.resetModules(); await fn(await import('../../src/lib/server/ratelimit')); }
    finally { process.env.PG_URL_OPERATIONAL = real; stall.close(); }
  };

  it('sign-in codes have a lane of their own, apart from enrolment (which any signed-in session can reach)', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    await m.limited('mfa:' + randomBytes(3).toString('hex'), 6, 60_000);
    await m.limited('passkey-enrol:' + randomBytes(3).toString('hex'), 10, 60_000);
    const s = m._poolStats();
    expect(s.signinPool).toBeTruthy();
    expect(s.accountPool).toBeTruthy();
    expect(s.signinPool).not.toBe(s.accountPool);
  });

  it('once a key is over its limit on this process, further attempts are refused without asking the store at all', async () => {
    // the real store, each count finishing before the next: so only the short-circuit can stop the queries
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    const key = 'post:' + randomBytes(3).toString('hex');
    for (let i = 0; i < 3; i++) await m.limited(key, 2, 60_000);
    const before = m._queriesIssued();
    for (let i = 0; i < 20; i++) expect(await m.limited(key, 2, 60_000)).toBe(true);
    expect(m._queriesIssued()).toBe(before); // no query issued: the limiter is not a free flood tool
  });

  it('one key never has more than one query in flight: a single principal cannot fill a lane', async () => {
    await withStall(async (m) => {
      const key = 'mfa:' + randomBytes(3).toString('hex');
      const before = m._queriesIssued();
      await Promise.all(Array.from({ length: 20 }, () => m.overLimit(key, 6)));
      expect(m._queriesIssued() - before).toBe(1);
    });
  });
});

describe('every counted attempt reaches the shared bucket (L104, from the L102 security review)', () => {
  let owner: pg.Client;
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });
  beforeAll(() => { vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })); });
  const bucket = async (key: string) => {
    const { createHmac } = await import('node:crypto');
    const h = createHmac('sha256', process.env.SESSION_SECRET!).update('mcsa-rate:' + key).digest();
    return ((await owner.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1`, [h])).rows[0]?.n ?? 0) as number;
  };

  it('ten attempts at once on one ordinary key: all ten are counted in the shared bucket', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    const key = 'post:' + randomBytes(4).toString('hex');
    await Promise.all(Array.from({ length: 10 }, () => m.limited(key, 100, 60_000)));
    await expect.poll(() => bucket(key), { timeout: 3000 }).toBe(10);
  });

  it('a critical key under its limit is never refused just for being concurrent — and every attempt is counted', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    storeAnswers(m);
    const key = 'mfa:' + randomBytes(4).toString('hex');
    const rs = await Promise.all(Array.from({ length: 8 }, () => m.limited(key, 20, 60_000)));
    expect(rs.every((x) => x === false)).toBe(true);
    await expect.poll(() => bucket(key), { timeout: 3000 }).toBe(8);
    expect(m._queriesIssued()).toBeLessThan(8 + 2); // joined, not one query per attempt (the deltas add at most one each flush)
  });

  it('a slow store: an expert\'s next sign-in step is not refused because his previous query is still in flight (review, L104)', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const key = 'mfa:' + randomBytes(4).toString('hex');
      expect(await m.overLimit(key, 6)).toBe(false); // passkey options: its read stays in flight
      expect(await m.overLimit(key, 6)).toBe(false); // passkey verify, a moment later: still allowed
      expect(await m.limited(key, 6, 60_000)).toBe(false); // one wrong code
      expect(await m.overLimit(key, 6)).toBe(false); // the next code form: one failure, not "too many"
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });

  it('the per-process map does not grow without bound: expired windows are swept', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: {} })); // no store: this process counts alone
    try {
      const m = await import('../../src/lib/server/ratelimit');
      for (let i = 0; i < 5000; i++) await m.limited('beacon:' + i, 30, 1); // 1 ms windows, fresh keys
      await new Promise((r) => setTimeout(r, 5));
      expect(m.sweepLocal()).toBeLessThan(50);
      expect(m._localSize()).toBeLessThan(50);
    } finally {
      vi.doUnmock('$lib/server/private-env.js');
    }
  });
});

describe('sign-in codes: reserve before verifying (L105, from the independent review)', () => {
  beforeAll(() => { vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })); });
  const slowWrong = (counter: { n: number }) => async () => { counter.n++; await new Promise((r) => setTimeout(r, 60)); return { ok: false as const }; };

  it('a burst of 20 wrong codes at once: at most 6 ever reach verification', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    const key = 'mfa:' + randomBytes(4).toString('hex');
    const reached = { n: 0 };
    const out = await Promise.all(Array.from({ length: 20 }, () => m.guardedAttempt(key, 6, 5 * 60_000, slowWrong(reached))));
    expect(reached.n).toBeLessThanOrEqual(6);
    expect(out.filter((o) => o.limited).length).toBeGreaterThanOrEqual(14);
  });

  it('the same burst with the shared store stalled: still at most 6 (half, while this process counts alone: 3)', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const key = 'mfa:' + randomBytes(4).toString('hex');
      const reached = { n: 0 };
      await Promise.all(Array.from({ length: 20 }, () => m.guardedAttempt(key, 6, 5 * 60_000, slowWrong(reached))));
      expect(reached.n).toBeLessThanOrEqual(3);
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });

  it('honest sign-ins never use the budget: ten successes, then six wrong codes still all get checked', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    storeAnswers(m);
    const key = 'mfa:' + randomBytes(4).toString('hex');
    for (let i = 0; i < 10; i++) expect((await m.guardedAttempt(key, 6, 5 * 60_000, async () => ({ ok: true as const }))).limited).toBe(false);
    const reached = { n: 0 };
    for (let i = 0; i < 6; i++) await m.guardedAttempt(key, 6, 5 * 60_000, slowWrong(reached));
    expect(reached.n).toBe(6);
    expect((await m.guardedAttempt(key, 6, 5 * 60_000, slowWrong(reached))).limited).toBe(true); // the 7th
    expect(reached.n).toBe(6);
  });
});

describe('the per-process map has a hard cap and never evicts an open window (L106, from the L104 security review)', () => {
  const noStore = () => vi.doMock('$lib/server/private-env.js', () => ({ env: {} }));
  afterAll(() => { vi.doUnmock('$lib/server/private-env.js'); });

  it('a flood of fresh keys never evicts a counter whose window is still open', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(200);
    const victim = 'post:' + randomBytes(4).toString('hex');
    for (let i = 0; i < 5; i++) await m.limited(victim, 5, 60_000);
    for (let i = 0; i < 1000; i++) await m.limited('beacon:' + i, 30, 60_000); // open windows, all fresh
    expect(await m.limited(victim, 5, 60_000)).toBe(true); // its 6th: still counted, still limited
  });

  it('the cap holds for every kind of key, critical ones included', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(200);
    for (let i = 0; i < 1000; i++) await m.limited('recover:h' + i, 3, 60 * 60_000); // handles anyone can invent
    expect(m._localSize()).toBeLessThanOrEqual(200);
  });

  it('at a class cap with no shared store: a NEW key is still COUNTED (L111) — never refused for being new, never unlimited', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(50);
    for (let i = 0; i < 50; i++) await m.limited('recover:h' + i, 3, 60 * 60_000);
    expect(await m.limited('recover:fresh', 3, 60 * 60_000)).toBe(false); // not refused for being new (L106 refused it)
    expect(await m.limited('recover:fresh', 3, 60 * 60_000)).toBe(true); // counted: over half of 3 while counting alone
    for (let i = 0; i < 50; i++) await m.limited('post:p' + i, 30, 60_000);
    const r: boolean[] = [];
    for (let i = 0; i < 31; i++) r.push(await m.limited('post:fresh', 30, 60_000));
    expect(r.slice(0, 30).every((x) => x === false)).toBe(true);
    expect(r[30]).toBe(true); // counted: the 31st is refused (L106 counted it as 1 forever)
    expect(await m.overLimit('mfa:fresh', 6)).toBe(false);
  });

  it('beacons, recovery and sign-up each have their own map: filling one never touches another (L111)', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(20);
    for (let i = 0; i < 100; i++) await m.limited('beacon:' + i, 30, 60_000);
    for (let i = 0; i < 100; i++) await m.limited('recover:h' + i, 3, 60 * 60_000);
    const sizes = m._classSizes();
    expect(sizes.beacon).toBe(20);
    expect(sizes.recover).toBe(20);
    expect(sizes.auth).toBe(0);
    expect(sizes.signup).toBe(0);
  });

  it('a full map sweeps at most once a second: a flood of misses is not a full scan each (L111)', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(1000);
    for (let i = 0; i < 1000; i++) await m.limited('recover:h' + i, 3, 60 * 60_000);
    const before = m._sweepsRun();
    const t0 = Date.now();
    for (let i = 0; i < 5000; i++) await m.limited('recover:x' + i, 3, 60 * 60_000);
    const seconds = Math.ceil((Date.now() - t0) / 1000);
    expect(m._sweepsRun() - before).toBeLessThanOrEqual(seconds + 1);
  });

  it('a flood of invented recovery handles cannot lock anyone out of sign-in codes (review, L106)', async () => {
    vi.resetModules(); noStore();
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(50);
    for (let i = 0; i < 500; i++) await m.limited('recover:h' + i, 3, 60 * 60_000);
    for (let i = 0; i < 500; i++) await m.limited('signup:203.0.113.' + (i % 250), 60, 60 * 60_000);
    const fresh = 'mfa:' + randomBytes(4).toString('hex');
    expect(await m.limited(fresh, 6, 5 * 60_000)).toBe(false);
    const g = await m.guardedAttempt('mfa:' + randomBytes(4).toString('hex'), 6, 5 * 60_000, async () => ({ ok: true as const }));
    expect(g.limited).toBe(false);
  });

  it('at the cap WITH the shared store: a new critical key is decided by the shared count, not refused', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    const m = await import('../../src/lib/server/ratelimit');
    storeAnswers(m);
    m._setLocalCap(20);
    for (let i = 0; i < 20; i++) await m.limited('recover:' + randomBytes(4).toString('hex'), 3, 60 * 60_000); // fill the class
    const key = 'recover:' + randomBytes(4).toString('hex');
    expect(await m.limited(key, 3, 60 * 60_000)).toBe(false);
    expect(await m.limited(key, 3, 60 * 60_000)).toBe(false);
    expect(await m.limited(key, 3, 60 * 60_000)).toBe(false);
    expect(await m.limited(key, 3, 60 * 60_000)).toBe(true); // the shared count still limits it
  });
});

describe('refunds only undo what was applied, in the same window (L107, from the L105 security review)', () => {
  let owner: pg.Client;
  beforeAll(async () => {
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  const bucket = async (key: string) => {
    const { createHmac } = await import('node:crypto');
    const h = createHmac('sha256', process.env.SESSION_SECRET!).update('mcsa-rate:' + key).digest();
    return ((await owner.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1 AND reset_at >= now()`, [h])).rows[0]?.n ?? 0) as number;
  };

  it('a success that finishes after its window ended never refunds into the next window', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    const key = 'mfa:' + randomBytes(4).toString('hex');
    const W = 1500;
    const slowSuccess = m.guardedAttempt(key, 6, W, async () => { await new Promise((r) => setTimeout(r, W + 700)); return { ok: true as const }; });
    await new Promise((r) => setTimeout(r, W + 300)); // the first window has ended
    await m.guardedAttempt(key, 6, W, async () => ({ ok: false as const })); // a wrong code opens the next window: 1
    await slowSuccess; // its refund belongs to the old window
    await new Promise((r) => setTimeout(r, 300));
    expect(await bucket(key)).toBe(1);
  });

  it('a reservation that never reached the store is never refunded from it', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      vi.resetModules();
      const m = await import('../../src/lib/server/ratelimit');
      const key = 'mfa:' + randomBytes(4).toString('hex');
      await m.guardedAttempt(key, 6, 60_000, async () => ({ ok: true as const }));
      await new Promise((r) => setTimeout(r, 2500)); // past the pool's connect timeout: the increment failed
      expect(m._refundsIssued()).toBe(0);
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      stall.close();
    }
  });

  it('a reservation the store applied IS refunded on success (an honest sign-in uses no budget)', async () => {
    vi.resetModules();
    const m = await import('../../src/lib/server/ratelimit');
    const key = 'mfa:' + randomBytes(4).toString('hex');
    await m.guardedAttempt(key, 6, 60_000, async () => ({ ok: false as const }));
    await m.guardedAttempt(key, 6, 60_000, async () => ({ ok: true as const }));
    await expect.poll(() => bucket(key), { timeout: 3000 }).toBe(1);
    expect(m._refundsIssued()).toBe(1);
  });
});

describe('the overflow sketch is a fall-back figure only (L111, from the pre-commit review)', () => {
  const live = () => vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
  afterAll(() => { vi.doUnmock('$lib/server/private-env.js'); });

  it('store UP, recovery class full and its sketch inflated by an outsider: an honest first recovery is decided by the store', async () => {
    vi.resetModules(); live();
    const m = await import('../../src/lib/server/ratelimit');
    storeAnswers(m);
    m._setLocalCap(20); m._setSketchWidth(2);
    const tag = randomBytes(3).toString('hex');
    for (let i = 0; i < 20; i++) await m.limited(`recover:fill${tag}${i}`, 3, 60 * 60_000);
    for (let i = 0; i < 30; i++) await m.limited(`recover:junk${tag}${i}`, 3, 60 * 60_000); // ~15 per sketch slot
    const honest = 'recover:' + randomBytes(4).toString('hex');
    expect(await m.limited(honest, 3, 60 * 60_000)).toBe(false); // first try: not refused
    expect(await m.limited(honest, 3, 60 * 60_000)).toBe(false);
    expect(await m.limited(honest, 3, 60 * 60_000)).toBe(false);
    expect(await m.limited(honest, 3, 60 * 60_000)).toBe(true); // the shared count still limits him at 3
  });

  it('store UP, flood class full and its sketch inflated: a genuine help request from a new source is NOT marked as a flood', async () => {
    vi.resetModules(); live();
    const m = await import('../../src/lib/server/ratelimit');
    const flood = await import('../../src/lib/server/flood');
    m._setLocalCap(5); m._setSketchWidth(2);
    const tag = (Math.floor(Math.random() * 200) + 1).toString();
    for (let i = 0; i < 60; i++) await flood.floodMark(`2001:db8:${tag}::${i.toString(16)}`); // documentation range only
    expect(await flood.floodMark(`2001:db8:${tag}::ffff`)).toBeNull();
  });

  it('counting alone: a key counted in the sketch keeps that count when it moves into the map (no fresh start)', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: {} }));
    const m = await import('../../src/lib/server/ratelimit');
    m._setLocalCap(5); m._setSketchWidth(64);
    for (let i = 0; i < 5; i++) await m.limited('recover:short' + i, 3, 50); // fillers that expire at once
    const v = 'recover:victim';
    expect(await m.limited(v, 3, 60 * 60_000)).toBe(false); // counted in the sketch: 1 (half of 3 is 1)
    expect(await m.limited(v, 3, 60 * 60_000)).toBe(true); // 2
    await new Promise((r) => setTimeout(r, 1100)); // the fillers expire and the next full-map sweep may run
    expect(await m.limited(v, 3, 60 * 60_000)).toBe(true); // moved into the map carrying its count: still refused
  });
});

describe('re-queued deltas are bounded (L111, second pre-commit review)', () => {
  it('a store that refuses connections: 50 invented keys, each with a concurrent joiner, keep at most the cap re-queued', async () => {
    const refuse = net.createServer((s) => s.destroy()); // accepts and drops at once: every query fails fast
    await new Promise<void>((r) => refuse.listen(0, '127.0.0.1', () => r()));
    const real = process.env.PG_URL_OPERATIONAL;
    process.env.PG_URL_OPERATIONAL = `postgres://x:y@127.0.0.1:${(refuse.address() as net.AddressInfo).port}/refuse`;
    try {
      vi.resetModules();
      vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
      const m = await import('../../src/lib/server/ratelimit');
      m._setPendingCap(10);
      for (let i = 0; i < 50; i++) await Promise.all([m.limited('recover:inv' + i, 3, 60 * 60_000), m.limited('recover:inv' + i, 3, 60 * 60_000)]);
      await new Promise((r) => setTimeout(r, 2500)); // every query and every flush has failed by now
      expect(m._pendingSize()).toBeLessThanOrEqual(10);
    } finally {
      process.env.PG_URL_OPERATIONAL = real;
      refuse.close();
    }
  });
});
