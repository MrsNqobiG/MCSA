import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/** F507 (PR-36, AD-10): one long list never pushes another off the page. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 lesson-lists SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the lists of lessons staff work from (Tier 1, F507)', () => {
  let L: typeof import('../../src/lib/server/pro-lessons'), db: pg.Client; const made: string[] = [];
  const one = async (role: string) => { const id = randomUUID(); made.push(id); await db.query(`INSERT INTO operational.accounts (id, handle, role, pass_hash, expert_status) VALUES ($1, $2, $3, 'x', $4)`, [id, 'll_' + id.slice(0, 8), role, role === 'expert' ? 'verified' : 'none']); return { accountId: id, role }; };
  const put = (by: string, status: string, n: number, at: string) => db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, status, signed_at, live_at, updated_at) SELECT $1, 'Made-up ' || $2 || ' ' || i, repeat('Made-up words. ', 40), 'Made-up source', $2::text, now(), CASE WHEN $2 = 'live' THEN now() END, $4::timestamptz + (i || ' minutes')::interval FROM generate_series(1, $3::int) i RETURNING id`, [by, status, n, at]);
  beforeAll(async () => { L = await import('../../src/lib/server/pro-lessons'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); });
  afterAll(async () => { await db.query('DELETE FROM operational.pro_lessons WHERE author_id = ANY($1)', [made]); await db.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [made]); await db.end(); });

  it('a lesson just approved is there to publish, however many are live', async () => {
    const pro = await one('expert'), boss = await one('admin'); await put(pro.accountId, 'live', 201, '2001-01-01'); const id = (await put(pro.accountId, 'approved', 1, '2002-01-01')).rows[0].id;
    expect((await L.forAdmin(boss)).waiting.map((l) => l.id)).toContain(id);
    const few = await L.forAdmin(boss, 3); expect(few.live).toHaveLength(3); expect((await L.forAdmin(boss, 1000)).live.length).toBeGreaterThanOrEqual(201);
  });
  it("his own lessons stay on his page, however many of other men's wait; the longest waiting comes first", async () => {
    const me = await one('expert'), other = await one('expert'), id = (await put(me.accountId, 'draft', 1, '2001-01-01')).rows[0].id, first = (await put(other.accountId, 'waiting', 201, '2001-02-01')).rows[0].id;
    const l = await L.lessonsFor(me); expect(l.mine.map((x) => x.id)).toEqual([id]); expect(l.toLook[0].id).toBe(first); expect((await L.lessonsFor(me, 3)).toLook).toHaveLength(3);
  });
});
