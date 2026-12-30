import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** J1 — /api/me carries the account's doors: "Your men" appears only once a mentorship row names him as the grootman. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL);
if (!HAVE_DB) console.error('TIER-1 me-doors SKIPPED: database not configured. Not closable on a skip.');

const down = vi.hoisted(() => ({ consents: false, rooms: false, today: false, card: false, care: false, clinical: null as null | ((what: string) => Promise<unknown>), sql: null as RegExp | null }));
const fail = () => Promise.reject(new Error('down'));
vi.mock('$lib/server/db', async (real) => { const m = await real<typeof import('../../src/lib/server/db')>(); return { ...m, getPool: (store: Parameters<typeof m.getPool>[0]) => { const pool = m.getPool(store); return !down.sql ? pool : new Proxy(pool, { get: (t, k) => (k === 'query' ? (sql: string, p: unknown[]) => (down.sql?.test(sql) ? fail() : t.query(sql, p)) : Reflect.get(t, k)) }); } }; });
vi.mock('$lib/server/identity', async (real) => { const m = await real<typeof import('../../src/lib/server/identity')>(); return { ...m, currentConsents: (id: string) => (down.consents ? fail() : m.currentConsents(id)) }; });
vi.mock('$lib/server/posts', async (real) => { const m = await real<typeof import('../../src/lib/server/posts')>(); return { ...m, myRooms: (id: string) => (down.rooms ? fail() : m.myRooms(id)) }; });
vi.mock('$lib/server/checkin-today', async (real) => { const m = await real<typeof import('../../src/lib/server/checkin-today')>(); return { ...m, checkedInToday: (id: string) => (down.clinical ? down.clinical('today') : down.today ? fail() : m.checkedInToday(id)) }; });
vi.mock('$lib/server/welcome', async (real) => { const m = await real<typeof import('../../src/lib/server/welcome')>(); return { ...m, myCard: (id: string) => (down.card ? fail() : m.myCard(id)) }; });
vi.mock('$lib/server/care', async (real) => { const m = await real<typeof import('../../src/lib/server/care')>(); return { ...m, ownThreads: (id: string) => (down.clinical ? down.clinical('care') : down.care ? fail() : m.ownThreads(id)) }; });

describe.skipIf(!HAVE_DB)('/api/me doors', () => {
  let id: typeof import('../../src/lib/server/identity');
  let me: typeof import('../../src/routes/api/me/+server');
  let op: pg.Pool;
  const join = async () => {
    const handle = 'D_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const doors = async (a: { accountId: string; handle: string }) => {
    const session = { id: 's', accountId: a.accountId, handle: a.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false };
    const body = await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session } })).json();
    return (body.doors as { href: string }[]).map((d) => d.href);
  };
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    me = await import('../../src/routes/api/me/+server');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('the clinical store never answers: he has his page within three seconds, its two questions are asked one after the other, and what is not known is "not known"', async () => {
    const man = await join(), asked: string[] = [], at: number[] = [], t0 = Date.now(), get = async () => (await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { id: 's', accountId: man.accountId, handle: man.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false } } })).json()) as Record<string, unknown>;
    try {
      down.clinical = (what) => { asked.push(what); return new Promise(() => {}); }; const body = await get(), took = Date.now() - t0;
      expect(body).toMatchObject({ signedIn: true, handle: man.handle }); expect([asked, took >= 2900, took < 4500], 'the second is not begun once the time is up').toEqual([['today'], true, true]);
      asked.length = 0; down.clinical = async (what) => { asked.push(what); at.push(Date.now()); await new Promise((ok) => setTimeout(ok, 300)); return what === 'care' ? [{}] : true; }; await get(); expect(asked).toEqual(['today', 'care']); expect(at[1] - at[0], 'one connection at a time').toBeGreaterThanOrEqual(290);
    } finally { down.clinical = null; }
  });
  it('a man with no mentorship has no "Your men"; once he mentors someone he has it; the man he mentors does not', async () => {
    const man = await join();
    const groot = await join();
    expect(await doors(groot)).not.toContain('/grootman');
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, groot.accountId]);
    expect(await doors(groot)).toContain('/grootman');
    expect(await doors(man)).not.toContain('/grootman');
    expect(await doors(man)).toContain('/goals');
    // an ended mentorship is no longer a door
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [groot.accountId]);
    expect(await doors(groot)).not.toContain('/grootman');
  });

  it.each([['its tables are locked', true], ['every connection to it is taken', false]])('the clinical store stands still, %s: he is still known here, long before his phone gives up', async (_w, locked) => {
    const man = await join(), session = { id: 's', accountId: man.accountId, handle: man.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false }, { getPool } = await import('../../src/lib/server/db');
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), pool = getPool('clinical'), taken: pg.PoolClient[] = [];
    await owner.connect();
    try {
      if (locked) await owner.query('BEGIN; LOCK TABLE clinical.checkins, clinical.crisis_tickets IN ACCESS EXCLUSIVE MODE'); else while (taken.length < (pool.options.max ?? 10)) taken.push(await pool.connect());
      const from = Date.now(), r = await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session } });
      expect([r.status, await r.json()]).toEqual([200, expect.objectContaining({ signedIn: true, handle: man.handle, checkedInToday: null })]); expect(Date.now() - from).toBeLessThan(6000);
    } finally { if (locked) await owner.query('ROLLBACK'); await owner.end(); for (const c of taken) c.release(); }
  });

  it('one read fails: a small one leaves only its own part out; one he needs makes it "ask again", never a guess', async () => {
    const man = await join();
    const session = { id: 's', accountId: man.accountId, handle: man.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false };
    const ask = async () => { const r = await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session } }); return [r.status, await r.json()] as const; };
    const [, whole] = await ask();
    expect(whole).toMatchObject({ signedIn: true, handle: man.handle, checkedInToday: false, stats: { posts: 0, respectGiven: 0 }, deletionRequestedAt: null });
    expect(Object.keys(whole.consents).length).toBeGreaterThan(0);
    for (const part of ['today', 'card', 'care'] as const) {
      down[part] = true;
      try { const [status, b] = await ask(); expect([status, b.signedIn, b.consents], part).toEqual([200, true, whole.consents]); if (part === 'today') expect(b.checkedInToday).toBeNull(); }
      finally { down[part] = false; }
    }
    const m = await import('../../src/lib/server/metrics');
    for (const part of ['consents', 'rooms'] as const) {
      down[part] = true; m.snapshotAndReset();
      try { expect(await ask(), part).toEqual([503, { ok: false, reason: 'unavailable' }]); expect(m.snapshotAndReset().failOpen.session_answer_failed, 'and the monitor hears of it').toBe(1); } finally { down[part] = false; }
    }
  });

  it('his own record: what he set, counts of what he wrote and gave, his thread and when he joined; a lost lookup is not "signed out"', async () => {
    await (await import('../../src/lib/server/posts')).ensureRooms(); // the server makes them when it starts
    const man = await join(), other = await join(), gbvRoom = (await import('../../config/gbv.v0.json')).default.room.id;
    const ask = async (role = 'member') => (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { id: 's', accountId: man.accountId, handle: man.handle, role, expertStatus: 'none', mfaEnrolled: false } } })).json();
    const bare = await ask();
    expect([bare.avatarRecipe, bare.scene, bare.role, Array.isArray(bare.rooms), Math.abs(Date.now() - Date.parse(bare.joinedAt)) < 60_000]).toEqual([{}, null, 'member', true, true]);
    expect(bare.doors.map((d: { href: string }) => d.href)).not.toContain('/care');
    await op.query(`INSERT INTO operational.profiles (account_id, avatar_recipe, scene) VALUES ($1, '{"skin":2}', 'dawn') ON CONFLICT (account_id) DO UPDATE SET avatar_recipe = excluded.avatar_recipe, scene = excluded.scene`, [man.accountId]);
    const room = (await op.query(`SELECT id FROM operational.rooms WHERE id <> $1 AND id NOT LIKE 'fs-%' ORDER BY id LIMIT 1`, [gbvRoom])).rows[0].id;
    const post = async (by: string, where: string) => (await op.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, 'synthetic words') RETURNING id`, [by, where])).rows[0].id as string;
    await post(man.accountId, room); await post(man.accountId, gbvRoom); // the sensitive room is never counted
    const theirs = await post(other.accountId, room);
    await op.query(`INSERT INTO operational.reactions (post_id, account_id, kind) VALUES ($1, $2, 'respect')`, [theirs, man.accountId]);
    await op.query(`UPDATE operational.accounts SET deletion_requested_at = '2026-12-01T08:00:00Z' WHERE id = $1`, [man.accountId]);
    const { ticketId } = await (await import('../../src/lib/server/triage')).raiseTicket({ raisedBy: man.accountId, source: 'help', hint: 'not_safe' });
    try {
      const full = await ask();
      expect(full).toMatchObject({ stats: { posts: 1, respectGiven: 1 }, avatarRecipe: { skin: 2 }, scene: 'dawn', deletionRequestedAt: '2026-12-01T08:00:00.000Z' });
      expect(full.doors.map((d: { href: string }) => d.href)).toContain('/care');
    } finally {
      const cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticketId]); await cl.end();
      await op.query(`UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1`, [man.accountId]);
    }
    const lost = await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null, sessionUnknown: true } });
    expect([lost.status, await lost.json()]).toEqual([503, { ok: false, reason: 'unavailable' }]);
  });

  it('counts or mentorship cannot be read: a dash and no door; his messages not known: the way to them stays; and he is still signed in', async () => {
    const groot = await join(), man = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, groot.accountId]);
    const ask = async () => (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { id: 's', accountId: groot.accountId, handle: groot.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false } } })).json();
    try {
      down.sql = /AS respect/; expect(await ask()).toMatchObject({ signedIn: true, stats: null });
      down.sql = /mentorship/; const b = await ask();
      expect([b.signedIn, b.doors.some((d: { href: string }) => d.href === '/grootman')]).toEqual([true, false]);
      down.care = true; down.sql = null; expect((await ask()).doors.map((d: { href: string }) => d.href)).toContain('/care');
    } finally { down.sql = null; down.care = false; }
  });

  it('a new man is led to his welcome card until he shares it; staff never are; an account that is gone is not a crash', async () => {
    const man = await join(), welcome = await import('../../src/lib/server/welcome');
    expect(await doors(man)).toContain('/welcome/card');
    down.card = true; try { expect(await doors(man)).not.toContain('/welcome/card'); } finally { down.card = false; }
    expect(await welcome.shareCard(man.accountId, false)).toEqual({ ok: true });
    expect(await doors(man)).not.toContain('/welcome/card');
    const late = await join();
    const own = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await own.connect();
    await own.query(`UPDATE operational.accounts SET created_at = now() - interval '400 days' WHERE id = $1`, [late.accountId]); await own.end();
    expect(await doors(late)).not.toContain('/welcome/card');
    const gone = await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { id: 's', accountId: '00000000-0000-4000-8000-00000000dead', handle: 'g', role: 'moderator', expertStatus: 'none', mfaEnrolled: true } } })).json();
    expect(gone).toMatchObject({ signedIn: true, avatarRecipe: {}, scene: null, joinedAt: null, deletionRequestedAt: null });
  });

  it('signed out: no doors field at all', async () => {
    const body = await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null } })).json();
    expect(body).toEqual({ signedIn: false });
  });
});
