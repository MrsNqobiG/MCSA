import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const QUEUE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-refusal-queue-')), 'audit-queue.jsonl');
process.env.AUDIT_QUEUE_PATH = QUEUE; // before the modules load: overflow never lands in the repo's data/

/**
 * L377/L378 (operator, 26 Nov: "Yes, audit event ... when, which route, and a staff or pseudonymous reference only. No
 * content."; 29 Nov via the supervisor: log EVERY refused attempt). A signed-in account refused at a staff area leaves an
 * entry in the hash-chained audit log for each refused request: who (account id), SvelteKit's route pattern (or
 * "/<area>/(unmatched)" for a path no route answers) and the method; no role, no path, no content. Signed-out attempts,
 * redirects and a failed sign-in check leave none. Real database: each entry is read back with the audit role, and each
 * is linked to the row before it in the chain. Its s23 export shows him the route and method of his own entries.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-refusal-audit SKIPPED: database not configured. Not closable on a skip.');

type S = App.Locals['session'];

describe.skipIf(!HAVE_DB)('a refused staff attempt is an audit event (Tier 1)', () => {
  let gateMod: typeof import('../../src/lib/server/staff-gate');
  let au: pg.Pool;
  const sess = (role: string, extra: Record<string, unknown> = {}): S => ({ accountId: randomUUID(), role, expertStatus: 'none', mfaEnrolled: true, ...extra }) as unknown as S;
  const rows = async (actor: string) => (await au.query(`SELECT event_type, meta, prev_hash, hash, chain_seq FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows;
  /** each row's prev_hash is the hash of the row just before it in the chain (by chain_seq), not merely present */
  const linked = async (r: { prev_hash: Buffer; chain_seq: string }) => {
    // L398: the row just BEFORE it in the chain (a failed insert can leave a gap in chain_seq; exact seq-1 was flaky)
    const prev = (await au.query(`SELECT hash FROM audit.log WHERE chain_seq < $1 ORDER BY chain_seq DESC LIMIT 1`, [r.chain_seq])).rows[0];
    return Boolean(prev) && Buffer.compare(prev.hash, r.prev_hash) === 0;
  };

  beforeAll(async () => {
    gateMod = await import('../../src/lib/server/staff-gate');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await au.end(); };
  });

  it('a member refused on two admin routes and an unbuilt one: three entries that can be told apart, each linked into the chain', async () => {
    const s = sess('member');
    const gate = gateMod.staffGate('/admin/decrypt', s, 'POST');
    expect(gate).toEqual({ status: 403, area: 'admin' });
    expect(await gateMod.recordRefusal(gate, s, 'POST', false, '/admin/decrypt')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/chain', s, 'GET'), s, 'GET', false, '/admin/chain')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/his-own-words', s, 'GET'), s, 'GET', false, null)).toBe(true);
    const got = await rows(s!.accountId);
    expect(got.map((r) => r.event_type)).toEqual(['staff.area_refused', 'staff.area_refused', 'staff.area_refused']);
    expect(got.map((r) => r.meta)).toEqual([{ route: '/admin/decrypt', method: 'POST' }, { route: '/admin/chain', method: 'GET' }, { route: '/admin/(unmatched)', method: 'GET' }]);
    for (const r of got) expect(await linked(r), 'linked to the row before it').toBe(true);
  });

  it('every refused request is written, the same one again included (operator 29 Nov: log every refused attempt)', async () => {
    const s = sess('moderator');
    const g = gateMod.staffGate('/admin', s, 'GET');
    for (let i = 0; i < 3; i++) expect(await gateMod.recordRefusal(g, s, 'GET', false, '/admin/security')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/review/x', s, 'GET'), s, 'GET', false, null)).toBe(false); // a moderator may use /review: the gate lets him through, nothing to write
    expect((await rows(s!.accountId)).map((r) => `${r.meta.method} ${r.meta.route}`)).toEqual(['GET /admin/security', 'GET /admin/security', 'GET /admin/security']);
  });

  it('nothing is written for a signed-out attempt, a redirect (the E3 wall, enrolment), or a failed sign-in check', async () => {
    const before = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    const pendingExpert = sess('expert', { expertStatus: 'pending' });
    const noMfa = sess('admin', { mfaEnrolled: false });
    const member = sess('member');
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', null, 'GET'), null, 'GET', false, '/expert')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', pendingExpert, 'GET'), pendingExpert, 'GET', false, '/expert')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', noMfa, 'GET'), noMfa, 'GET', false, '/admin')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', member, 'GET'), member, 'GET', true, '/admin')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/help', member, 'GET'), member, 'GET', false, '/help')).toBe(false);
    const after = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    expect(after).toBe(before);
  });
  it('his s23 export shows the route and method of his own refused attempts, and only his', async () => {
    const id = await import('../../src/lib/server/identity');
    const rights = await import('../../src/lib/server/rights');
    const { randomBytes } = await import('node:crypto');
    const res = await id.signUp({ handle: 'RF_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const me = { accountId: res.accountId, role: 'member', expertStatus: 'none', mfaEnrolled: false } as unknown as S;
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/decrypt', me, 'POST'), me, 'POST', false, '/admin/decrypt')).toBe(true);
    const out = await rights.exportData(res.accountId) as unknown as { accessLog: { event_type: string; route: string | null; method: string | null; by_you: boolean }[] };
    const mine = out.accessLog.filter((r) => r.event_type === 'staff.area_refused');
    expect(mine).toHaveLength(1);
    expect([mine[0].route, mine[0].method, mine[0].by_you]).toEqual(['/admin/decrypt', 'POST', true]);
    for (const r of out.accessLog.filter((x) => x.event_type !== 'staff.area_refused')) expect([r.route, r.method]).toEqual([null, null]);
  });
  it('L395: his export is never cut and never one giant query: it is read in pages and streamed; past his 30 an hour, the count shows', async () => {
    const id = await import('../../src/lib/server/identity');
    const rights = await import('../../src/lib/server/rights');
    const { randomBytes } = await import('node:crypto');
    const res = await id.signUp({ handle: 'RP_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const me = { accountId: res.accountId, role: 'member', expertStatus: 'none', mfaEnrolled: false } as unknown as S;
    const g = gateMod.staffGate('/admin', me, 'GET');
    const H = Date.UTC(2026, 10, 30, 9);
    for (let i = 0; i < 33; i++) await gateMod.recordRefusal(g, me, 'GET', false, '/admin', H + i);
    await gateMod.flushRefusalTallies(H + 3600e3);
    // L398 (gate): more than 1,000 more rows of his (as the owner role, fast), so a cap at any size up to that would show
    const ownerPool = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try { await ownerPool.query(`INSERT INTO audit.log (actor, event_type, meta) SELECT $1, 'test.export_bulk', jsonb_build_object('i', g) FROM generate_series(1, 1100) g`, [res.accountId]); }
    finally { await ownerPool.end(); }
    const whole = await rights.exportData(res.accountId, { pageSize: 7 }) as unknown as { accessLog: { at: string; event_type: string; count: number | null }[] };
    expect(whole.accessLog.filter((r) => r.event_type === 'staff.area_refused')).toHaveLength(30);
    expect(whole.accessLog.filter((r) => r.event_type === 'staff.area_refused_more').map((r) => r.count)).toEqual([3]);
    // exactly the database's own rows for the same predicate, in the same order: nothing lost, nothing repeated
    const db = (await au.query(`SELECT at, event_type FROM audit.log WHERE actor = $1 OR meta->>'accountRef' = $1 ORDER BY id DESC`, [res.accountId])).rows;
    expect(whole.accessLog.length).toBeGreaterThan(1100);
    expect(whole.accessLog.map((r) => [new Date(r.at).toISOString(), r.event_type])).toEqual(db.map((r) => [new Date(r.at).toISOString(), r.event_type]));
    // the streamed body is the same JSON, read page by page
    const body = await new Response(await rights.exportStream(res.accountId, { pageSize: 7 })).text();
    const streamed = JSON.parse(body) as { accessLog: unknown[]; notice: string };
    expect(streamed.accessLog.length).toBe(whole.accessLog.length + 1); // + the first download's own subject.access_export entry
    expect((streamed.accessLog as { event_type: string }[]).slice(1).map((r) => r.event_type)).toEqual(whole.accessLog.map((r) => r.event_type));
    expect(streamed.notice).toMatch(/may not show yet/);
  });
  it('L395 (gate TR-12): refusals past the backlog go to the overflow file, and a drain puts each into the chain, linked, with its route and method', async () => {
    const queue = await import('../../src/lib/server/audit-queue');
    const rights = await import('../../src/lib/server/rights');
    const id = await import('../../src/lib/server/identity');
    const { randomBytes } = await import('node:crypto');
    const res = await id.signUp({ handle: 'RO_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    await queue.drainAuditQueue();
    const others = Array.from({ length: gateMod.REFUSAL_BACKLOG }, () => sess('member'));
    const me = { accountId: res.accountId, role: 'member', expertStatus: 'none', mfaEnrolled: false } as unknown as S;
    // fill the serial writer's backlog with other accounts, then his refusal arrives: it must go to the overflow file
    const all = [...others.map((o) => gateMod.recordRefusal(gateMod.staffGate('/admin', o, 'GET'), o, 'GET', false, '/admin')),
      gateMod.recordRefusal(gateMod.staffGate('/admin/chain', me, 'POST'), me, 'POST', false, '/admin/chain')];
    await Promise.all(all);
    const overflow = QUEUE.replace(/\.jsonl$/, '') + '.overflow.jsonl';
    expect(fs.readFileSync(overflow, 'utf8')).toContain(res.accountId);
    expect((await rows(res.accountId)).filter((r) => r.event_type === 'staff.area_refused'), 'not in the log until the drain').toHaveLength(0);
    await queue.drainAuditQueue();
    const mine = (await rows(res.accountId)).filter((r) => r.event_type === 'staff.area_refused');
    expect(mine).toHaveLength(1);
    expect([mine[0].meta.route, mine[0].meta.method, mine[0].meta.replayed]).toEqual(['/admin/chain', 'POST', true]);
    expect(await linked(mine[0])).toBe(true);
    const out = await rights.exportData(res.accountId) as unknown as { accessLog: { event_type: string; route: string | null; method: string | null }[] };
    expect(out.accessLog.filter((r) => r.event_type === 'staff.area_refused').map((r) => [r.route, r.method])).toEqual([['/admin/chain', 'POST']]);
    expect(queue.queueStats().depth).toBe(0);
  });

  it('L398: a failure in the middle of the streamed download ERRORS the stream, never a file that looks whole', async () => {
    vi.resetModules();
    let calls = 0;
    const real = await import('../../src/lib/server/db');
    vi.doMock('../../src/lib/server/db', () => ({ ...real, getPool: (store: string) => {
      const p = real.getPool(store as never);
      if (store !== 'audit') return p;
      return { query: (sql: string, params: unknown[]) => (/WITH mine AS/.test(sql) && ++calls === 2 ? Promise.reject(new Error('store down')) : p.query(sql, params)) };
    } }));
    try {
      const rights = await import('../../src/lib/server/rights');
      const id = await import('../../src/lib/server/identity');
      const res = await id.signUp({ handle: 'RS_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      if (!res.ok) throw new Error('signup failed');
      const stream = await rights.exportStream(res.accountId, { pageSize: 1 });
      await expect(new Response(stream).text()).rejects.toThrow();
    } finally { vi.doUnmock('../../src/lib/server/db'); vi.resetModules(); }
  });

  it('L398 (gate, pre-existing): an expert\'s own professional file is in his download', async () => {
    const rights = await import('../../src/lib/server/rights');
    const id = await import('../../src/lib/server/identity');
    const res = await id.signUp({ handle: 'RX_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const ownerPool = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try { await ownerPool.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Counsellor', '5-10') ON CONFLICT (account_id) DO UPDATE SET profession = 'Counsellor'`, [res.accountId]); }
    finally { await ownerPool.end(); }
    const out = await rights.exportData(res.accountId) as unknown as { expertFile?: { profession?: string } };
    expect(out.expertFile?.profession).toBe('Counsellor');
  });

  it('L401 (gate): the ticket branch too, exactly: an expert\'s reads of HIS help request, overlapping rows once, paged', async () => {
    const rights = await import('../../src/lib/server/rights');
    const id = await import('../../src/lib/server/identity');
    const triage = await import('../../src/lib/server/triage');
    const res = await id.signUp({ handle: 'RT_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const t = await triage.raiseTicket({ raisedBy: res.accountId, source: 'manual' });
    const expert = randomUUID();
    const ownerPool = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      await ownerPool.query(`INSERT INTO audit.log (actor, event_type, meta) SELECT $1, 'clinical.decrypt', jsonb_build_object('ticketId', $2::text, 'i', g) FROM generate_series(1, 23) g`, [expert, t.ticketId]);
      // rows that match two branches at once (his ticket AND his account): each must appear once
      await ownerPool.query(`INSERT INTO audit.log (actor, event_type, meta) SELECT $1, 'test.overlap', jsonb_build_object('ticketId', $2::text, 'accountRef', $1::text, 'i', g) FROM generate_series(1, 4) g`, [res.accountId, t.ticketId]);
    } finally { await ownerPool.end(); }
    const out = await rights.exportData(res.accountId, { pageSize: 5 }) as unknown as { accessLog: { at: string; event_type: string; by_you: boolean }[] };
    const db = (await au.query(`SELECT COALESCE((meta->>'originalAt')::timestamptz, at) AS at, event_type FROM audit.log WHERE actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1 ORDER BY id DESC`, [res.accountId, [res.accountId, t.ticketId]])).rows;
    expect(out.accessLog.map((r) => [new Date(r.at).toISOString(), r.event_type])).toEqual(db.map((r) => [new Date(r.at).toISOString(), r.event_type]));
    expect(out.accessLog.filter((r) => r.event_type === 'clinical.decrypt' && !r.by_you)).toHaveLength(23);
    expect(out.accessLog.filter((r) => r.event_type === 'test.overlap')).toHaveLength(4);
  });

  it('L401 (gate): each branch of the page query is an index read (migration 0041), never a walk of the log', async () => {
    const ownerPool = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      const c = await ownerPool.connect();
      try {
        await c.query('SET enable_seqscan = off');
        const plan = JSON.stringify((await c.query(`EXPLAIN (FORMAT JSON) WITH mine AS (
          (SELECT id FROM audit.log WHERE actor = 'x' AND (NULL::bigint IS NULL OR id < NULL::bigint) ORDER BY id DESC LIMIT 7)
          UNION (SELECT id FROM audit.log WHERE meta ? 'ticketId' AND meta->>'ticketId' = ANY(ARRAY['t']) ORDER BY id DESC LIMIT 7)
          UNION (SELECT id FROM audit.log WHERE meta ? 'accountRef' AND meta->>'accountRef' = 'x' ORDER BY id DESC LIMIT 7)) SELECT id FROM mine`)).rows[0]);
        for (const idx of ['audit_log_actor_id_idx', 'audit_log_ticket_id_idx', 'audit_log_account_ref_idx']) expect(plan).toContain(idx);
        expect(plan).not.toContain('Seq Scan');
      } finally { c.release(); }
    } finally { await ownerPool.end(); }
  });
});
