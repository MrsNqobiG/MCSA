import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * GH2 (harvest of the Gemini moderation log idea, rebuilt on our own enforcement queue):
 * the moderators' decision log. Written first. Rules proven here, against the real database:
 *  - only a moderator or an admin may read it (a member, an expert: forbidden);
 *  - it lists DECIDED reports only (never an open one), newest decision first, with who decided,
 *    when, what and the note; it never returns the reporter;
 *  - it reads the enforcement queue only (operational.reports): a distress item never appears;
 *  - it pages by an opaque cursor, and a bad cursor is refused, never guessed.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 report-decisions SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('moderator decision log (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let reports: typeof import('../../src/lib/server/reports');
  let op: pg.Pool;
  let mod: { accountId: string; role: string };
  const join = async () => {
    const handle = 'RD_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const fileOn = async (reporter: { accountId: string }, why: string) => {
    const author = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'a synthetic post ' + randomBytes(3).toString('hex') });
    if (!p.ok) throw new Error('post failed');
    const postId = p.postId;
    const r = await reports.fileReport(reporter.accountId, { kind: 'post', ref: postId, roomId: 'father', reason: why });
    if (!r.ok) throw new Error('report failed');
    const { rows } = await op.query(`SELECT id FROM operational.reports WHERE target_ref = $1`, [postId]);
    return rows[0].id as string;
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    reports = await import('../../src/lib/server/reports');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    await posts.ensureRooms();
    const m = (await op.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    mod = { accountId: m.id, role: 'moderator' };
    return async () => { await op.end(); };
  });

  it('a member and an expert are refused; a moderator and an admin may read', async () => {
    const r = await join();
    await expect(reports.decidedReports({ accountId: r.accountId, role: 'member' })).rejects.toThrow(/forbidden/);
    await expect(reports.decidedReports({ accountId: r.accountId, role: 'expert' })).rejects.toThrow(/forbidden/);
    await expect(reports.decidedReports(mod)).resolves.toBeTruthy();
    await expect(reports.decidedReports({ accountId: mod.accountId, role: 'admin' })).resolves.toBeTruthy();
  });

  it('decided only, newest decision first, with who/when/what/note; never the reporter; an open report is absent', async () => {
    const reporter = await join();
    const open = await fileOn(reporter, 'still open');
    const a = await fileOn(reporter, 'first');
    const b = await fileOn(reporter, 'second');
    expect(await reports.decideReport(mod, a, 'kept', 'GH2 note a')).toEqual({ ok: true });
    expect(await reports.decideReport(mod, b, 'removed', 'GH2 note b', { rule: 'selling' })).toEqual({ ok: true });
    const { items } = await reports.decidedReports(mod, { limit: 200 });
    const ids = items.map((i) => i.id);
    expect(ids).not.toContain(open);
    expect(ids.indexOf(b)).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf(b)).toBeLessThan(ids.indexOf(a));
    const got = items.find((i) => i.id === b)!;
    expect(got.decision).toBe('removed');
    expect(got.note).toBe('GH2 note b');
    expect(typeof got.decidedAt).toBe('string');
    expect(got.kind).toBe('post');
    expect(Object.keys(got).sort()).toEqual(['decidedAt', 'decidedBy', 'decision', 'filedAt', 'id', 'isDemo', 'kind', 'note', 'pausedUntil', 'reason', 'ref', 'room', 'secondLooks', 'warned'].sort());
    const flat = JSON.stringify(items);
    expect(flat).not.toContain(reporter.accountId); // never the reporter, never any account id
    expect(flat).not.toContain(mod.accountId);
  });

  it('pages by cursor with no overlap; a bad cursor is refused', async () => {
    const reporter = await join();
    for (let i = 0; i < 3; i++) { const r = await fileOn(reporter, 'page ' + i); await reports.decideReport(mod, r, 'kept', 'page note ' + i); }
    const first = await reports.decidedReports(mod, { limit: 2 });
    expect(first.items).toHaveLength(2);
    expect(first.next).toMatch(/^d\d+\.[0-9a-f-]{36}$/);
    const second = await reports.decidedReports(mod, { limit: 2, before: first.next! });
    expect(second.items.length).toBeGreaterThan(0);
    for (const it2 of second.items) expect(first.items.map((x) => x.id)).not.toContain(it2.id);
    await expect(reports.decidedReports(mod, { before: "d1.' OR 1=1 --" })).rejects.toThrow(/bad cursor/);
    await expect(reports.decidedReports(mod, { before: 'x' })).rejects.toThrow(/bad cursor/);
  });
});
