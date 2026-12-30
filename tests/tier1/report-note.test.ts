import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import mod from '../../config/moderation.v0.json';

/** MD-09 (L984) — a moderator's note is his choice, except when he keeps what was reported often. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 report-note SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the note with a decision', () => {
  let r: typeof import('../../src/lib/server/reports'), detail: typeof import('../../src/lib/server/report-detail'), owner: pg.Client, me: { accountId: string; role: string };
  const account = async (role: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['rn_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  beforeAll(async () => {
    r = await import('../../src/lib/server/reports'); detail = await import('../../src/lib/server/report-detail');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    me = { accountId: await account('moderator'), role: 'moderator' };
    return async () => { await owner.end(); };
  });
  /** a post that `n` men reported */
  const reported = async (n: number) => {
    const post = (await owner.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic reported post') RETURNING id`, [await account('member')])).rows[0].id as string;
    for (let i = 0; i < n; i++) expect(await r.fileReport(await account('member'), { kind: 'post', ref: post })).toEqual({ ok: true });
    const ids = (await owner.query('SELECT id FROM operational.reports WHERE target_ref = $1 ORDER BY created_at', [post])).rows.map((x) => x.id as string);
    return { post, ids };
  };
  const row = async (id: string) => (await owner.query('SELECT status, decision_note FROM operational.reports WHERE id = $1', [id])).rows[0];
  const MOST = mod.noteWhenReported;

  it('without a note: a removal with its rule, and keeping what was reported less often', async () => {
    const a = await reported(1); expect(await r.decideReport(me, a.ids[0], 'removed', '  ', { rule: 'selling' })).toEqual({ ok: true });
    expect(await row(a.ids[0])).toEqual({ status: 'removed', decision_note: '' });
    const b = await reported(MOST - 1); expect(await r.decideReport(me, b.ids[0], 'kept', '')).toEqual({ ok: true });
    // a removal still needs the rule he reads, and a note is never longer than its place
    const c = await reported(1); expect(await r.decideReport(me, c.ids[0], 'removed', '')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await r.decideReport(me, c.ids[0], 'kept', 'x'.repeat(301))).toEqual({ ok: false, reason: 'bad_request' });
  });

  it('keeping what was reported that often needs one, a warning that keeps it up too; the report stays open until then; removing it does not', async () => {
    const a = await reported(MOST), [first, second] = a.ids;
    expect(await r.decideReport(me, first, 'kept', ' ')).toEqual({ ok: false, reason: 'needs_note' });
    expect(await r.decideReport(me, first, 'kept', '', { rule: 'shaming', warn: true })).toEqual({ ok: false, reason: 'needs_note' });
    expect((await row(first)).status).toBe('open');
    expect(await r.decideReport(me, first, 'kept', 'read it twice, he means well')).toEqual({ ok: true });
    // reports that were decided count too, so the last one of the three is not a way around it
    expect(await r.decideReport(me, second, 'kept', '')).toEqual({ ok: false, reason: 'needs_note' });
    expect(await r.decideReport(me, second, 'removed', '', { rule: 'hate' })).toEqual({ ok: true });
  });

  it('the list and the report say how often it was reported, so he knows before he presses', async () => {
    const a = await reported(MOST);
    expect((await r.openReportsWithSubjects(200, me.accountId)).items.find((x) => x.id === a.ids[0])?.times).toBe(MOST);
    expect((await detail.reportDetail(me, a.ids[0]))?.report.times).toBe(MOST);
  });
});
