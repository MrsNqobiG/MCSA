import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * U10 (D1 Room health): signals about a room, never about one man. Real counts per South African day over 14 days, the
 * week-on-week change, open ABUSE reports (never the distress queue) and the last moderator decision. Private Firesides
 * left out. State word by the OPS-UNSIGNED rule in config/room-health.v0.json. Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 room-health SKIPPED: database not configured.');

describe('room state rule (config/room-health.v0.json)', async () => {
  const { stateFor } = await import('../../src/lib/server/room-health');
  it('drops of 30% or more need a visit; rises of 30% or more are busy; under 5 a week is quiet; else steady', () => {
    expect(stateFor(6, 10)).toEqual({ changePct: -40, state: 'Needs a visit' });
    expect(stateFor(14, 10)).toEqual({ changePct: 40, state: 'Busy' });
    expect(stateFor(9, 10)).toEqual({ changePct: -10, state: 'Steady' });
    expect(stateFor(3, 4)).toEqual({ changePct: null, state: 'Quiet' }); // too few last week to compare
    expect(stateFor(7, 0)).toEqual({ changePct: null, state: 'Steady' });
  });
});

describe.skipIf(!HAVE_DB)('room health from real data (D1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let rh: typeof import('../../src/lib/server/room-health');
  let owner: pg.Pool;
  const join = async () => {
    const res = await id.signUp({ handle: 'RH_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const father = async () => (await rh.roomHealth()).find((r) => r.id === 'father')!;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    rh = await import('../../src/lib/server/room-health');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('counts top-level posts per day, today last; a post 8 days old is last week; demo posts and replies never count', async () => {
    const a = await join();
    const before = await father();
    expect(before.days).toHaveLength(14);
    const p = await posts.createPost({ accountId: a, roomId: 'father', body: 'rh ' + randomBytes(3).toString('hex') });
    const old = await posts.createPost({ accountId: a, roomId: 'father', body: 'rh old ' + randomBytes(3).toString('hex') });
    if (!p.ok || !old.ok) throw new Error('post failed');
    await owner.query(`UPDATE operational.posts SET created_at = now() - interval '8 days' WHERE id = $1`, [old.postId]);
    const demo = await posts.createPost({ accountId: a, roomId: 'father', body: 'rh demo' });
    if (demo.ok) await owner.query(`UPDATE operational.posts SET is_demo = true WHERE id = $1`, [demo.postId]);
    await posts.createPost({ accountId: a, roomId: 'father', body: 'a reply', parentId: p.postId }).catch(() => null);
    const after = await father();
    expect(after.days[13] - before.days[13]).toBe(1);
    expect(after.thisWeek - before.thisWeek).toBe(1);
    expect(after.lastWeek - before.lastWeek).toBe(1);
  });

  it('open abuse reports count; a decision sets the last-decision day; the distress queue is never read', async () => {
    const a = await join(), mod = await join();
    const p = await posts.createPost({ accountId: a, roomId: 'father', body: 'rh rep ' + randomBytes(3).toString('hex') });
    if (!p.ok) throw new Error('post failed');
    const before = await father();
    const { rows } = await owner.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id) VALUES ($1, 'post', $2, 'father') RETURNING id`, [a, p.postId]);
    expect((await father()).openReports - before.openReports).toBe(1);
    await owner.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'fine' WHERE id = $1`, [rows[0].id, mod]);
    const after = await father();
    expect(after.openReports).toBe(before.openReports);
    expect(after.lastDecisionDays).toBe(0);
    const src = (await import('node:fs')).readFileSync('src/lib/server/room-health.ts', 'utf8');
    expect(src).not.toMatch(/review_items|crisis_tickets|clinical\./); // the two-queue rule: abuse only
  });

  it('never a handle, an account id or a post\'s words; private Firesides left out', async () => {
    const a = await join();
    const body = 'rh secret ' + randomBytes(4).toString('hex');
    await posts.createPost({ accountId: a, roomId: 'father', body });
    const all = await rh.roomHealth();
    const text = JSON.stringify(all);
    expect(text).not.toContain(body);
    expect(text).not.toContain(a);
    const priv = (await owner.query(`SELECT id FROM operational.rooms WHERE tier = 'private'`)).rows.map((r) => r.id);
    for (const pid of priv) expect(all.find((r) => r.id === pid)).toBeUndefined();
  });
});
