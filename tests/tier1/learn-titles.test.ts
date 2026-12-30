import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { matching } from '../../src/lib/learn-titles';

/** F254 (A16) — the public list search reads: only what is live and still on, nothing about any man. Real database, synthetic rows. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe('matching on the phone', () => {
  const l = [{ kind: 'Talk', title: 'Sleep and shift work', sub: 'Gauteng', about: 'For men on nights', href: '/a' }, { kind: 'Lesson', title: 'Money talk at home', sub: 'Counsel', about: '', href: '/b' }];
  it('every word, any order and case, in any part; blank words find nothing', () => {
    expect(matching(l, 'NIGHTS sleep').map((x) => x.href)).toEqual(['/a']); expect(matching(l, 'talk').map((x) => x.href)).toEqual(['/a', '/b']); expect(matching(l, 'sleep money')).toEqual([]); expect(matching(l, '   ')).toEqual([]); expect(matching(l, '.*')).toEqual([]);
  });
});
describe.skipIf(!HAVE_DB)('the list (Tier 1)', () => {
  let t: typeof import('../../src/lib/server/learn-titles'), db: pg.Client;
  beforeAll(async () => { t = await import('../../src/lib/server/learn-titles'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return () => db.end(); });
  it('live lessons and events to come; never a draft, a sensitive one, one that is over or called off, or who is coming', async () => {
    const w = 'zl' + randomBytes(4).toString('hex'), who = `lt_${randomBytes(4).toString('hex')}`, pro = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, [who])).rows[0].id;
    const lesson = (title: string, status: string, sensitive = false) => db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, sensitive, status, signed_at, live_at) VALUES ($1, $2, $3, 'x', $4, $5, now(), CASE WHEN $5 = 'live' THEN now() END)`, [pro, `${title} ${w}`, 'b'.repeat(500), sensitive, status]);
    const event = (title: string, from: string, to: string, off: string | null = null) => db.query(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at, posted_by, code, off_reason, off_at) VALUES ('braai', $1, 'A made-up braai', 'MCSA', 'Gauteng', 'A park', now() + $2::interval, now() + $3::interval, $4, 'ABCDEF', $5::text, CASE WHEN $5::text IS NULL THEN NULL ELSE now() END)`, [`${title} ${w}`, from, to, pro, off]);
    try {
      await lesson('live', 'live'); await lesson('waits', 'waiting'); await lesson('hard', 'approved', true); await event('soon', '1 day', '2 days'); await event('over', '-2 days', '-1 day'); await event('off', '1 day', '2 days', 'rain');
      const mine = (await t.learnTitles()).filter((x) => x.title.includes(w)); expect(mine.map((x) => x.title).sort()).toEqual([`live ${w}`, `soon ${w}`]); expect(mine.every((x) => x.about.length <= 200)).toBe(true);
      expect(Object.keys(mine[0]).sort()).toEqual(['about', 'href', 'kind', 'sub', 'title']); expect(JSON.stringify(mine)).not.toContain('ABCDEF');
    } finally { await db.query('DELETE FROM operational.events WHERE title LIKE $1', [`%${w}`]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [pro]); }
  });
});
