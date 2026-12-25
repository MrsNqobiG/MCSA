import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F239 (N65) — data requests from outside the app: the clock is right, nothing is tied to a man's account, the words are scrambled, only admins. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 rights-requests SKIPPED: databases not configured. Not closable on a skip.');
describe('the clock', async () => {
  const { clock, today } = await import('../../src/lib/server/rights-requests');
  it('counts from the day it reached us, over month and year ends', () => {
    expect(clock('2026-12-20', '2026-12-26', 30)).toEqual({ due: '2027-01-19', left: 24 }); expect(clock('2028-02-01', '2028-03-02', 30)).toEqual({ due: '2028-03-02', left: 0 }); expect(clock('2026-11-25', '2026-12-26', 30).left).toBe(-1);
  });
  it('a day starts at midnight in South Africa', () => { expect(today(new Date('2026-12-25T21:59:00Z'))).toBe('2026-12-25'); expect(today(new Date('2026-12-25T22:00:00Z'))).toBe('2026-12-26'); });
});
describe.skipIf(!HAVE_DB)('the queue (Tier 1)', () => {
  let R: typeof import('../../src/lib/server/rights-requests'), owner: pg.Client, a: { accountId: string; role: string }, b: typeof a, id = '', ref = '';
  const person = async (role: string) => ({ accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['rr_' + randomBytes(4).toString('hex'), role])).rows[0].id as string, role });
  const ago = (n: number) => R.today(new Date(Date.now() - n * 86_400_000));
  beforeAll(async () => { R = await import('../../src/lib/server/rights-requests'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); a = await person('admin'); b = await person('admin'); return async () => { await owner.end(); }; });

  it('the day it reached us must be a real day, not later than today and not over a year ago', async () => {
    for (const d of [ago(-1), ago(367), '2026-02-30', 'x', '']) expect((await R.openRequest(a, 'copy', 'letter', d)).ok, d).toBe(false);
    const r = await R.openRequest(a, 'delete', 'email', ago(R.DAYS + 2)); expect(r.ok).toBe(true); if (r.ok) ({ id, ref } = r); expect(ref).toMatch(/^[A-Z2-9]{6}$/); expect((await R.request(a, id))!.it).toMatchObject({ kind: 'delete', left: -2, taken: null, outcome: null });
  });
  it('one due today is open and not late; the late one is on top and is counted', async () => {
    const before = [await R.rightsOpen(), await R.rightsLate()], r = await R.openRequest(b, 'copy', 'contact', ago(R.DAYS)); expect([await R.rightsOpen(), await R.rightsLate()]).toEqual([before[0] + 1, before[1]]);
    const list = (await R.requests(a)).filter((x) => !x.closed).map((x) => x.id); expect(r.ok && list.indexOf(id) < list.indexOf(r.id)).toBe(true);
  });
  it('taken, noted, closed only with an answer written down, and opened again', async () => {
    expect(await R.takeRequest(b, id)).toBe('ok'); expect(await R.takeRequest(b, id)).toBe('same'); expect(await R.noteRequest(b, id, 'SECRETWORD told him')).toBe('ok'); expect(await R.closeRequest(a, id, 'done', '  ')).toBe('bad_words'); expect(await R.noteRequest(a, id, 'x'.repeat(601))).toBe('bad_words');
    expect((await Promise.all([R.closeRequest(a, id, 'done', 'one'), R.closeRequest(b, id, 'refused', 'two')])).sort()).toEqual(['gone', 'ok']); expect(await R.noteRequest(a, id, 'late')).toBe('gone');
    expect(await R.reopenRequest(a, id, 'he wrote again')).toBe('ok'); expect((await R.request(a, id))!.it).toMatchObject({ outcome: null, closed: null }); expect((await R.request(a, id))!.steps.map((s) => s.kind)).toEqual(['opened', 'taken', 'note', 'closed', 'reopened']);
    expect(await R.closeRequest(a, id, 'not_proved', 'he could not sign in')).toBe('ok'); const y = (await R.yearly(a)).find((x) => x.year === ago(R.DAYS + 2).slice(0, 4))!; expect(y.other).toBeGreaterThan(0); expect(y.came).toBe(y.done + y.refused + y.other + y.open);
  });
  it('ties nothing to a man: no column can hold his account, a name or a number, and no code here deletes or hands out data', async () => {
    const cols = (await owner.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = 'rights_requests' ORDER BY 1`)).rows.map((r) => r.column_name);
    expect(cols).toEqual(['came_by', 'came_on', 'captured_at', 'closed_at', 'derived_from', 'id', 'kind', 'opened_at', 'opened_by', 'outcome', 'pipeline_version', 'ref', 'source', 'taken_by']);
    const { readFileSync } = await import('node:fs'); for (const f of ['src/lib/server/rights-requests.ts', 'src/routes/admin/rights/+page.server.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/exportData|requestDeletion|purgeDue|server\/rights'/);
  });
  it('the words are scrambled in the store and never in the log, and no step can be changed or taken out', async () => {
    expect(JSON.stringify((await owner.query(`SELECT encode(words_enc, 'escape') AS t FROM operational.rights_steps WHERE request_id = $1`, [id])).rows)).not.toContain('SECRETWORD');
    const log = (await owner.query(`SELECT meta::text AS m FROM audit.log WHERE event_type LIKE 'rights_request.%' AND meta->>'request' = $1`, [id])).rows; expect(log).toHaveLength(6); expect(JSON.stringify(log)).not.toMatch(/SECRETWORD|wrote again/);
    const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect();
    for (const q of [`UPDATE operational.rights_steps SET kind = 'note'`, 'DELETE FROM operational.rights_steps', 'DELETE FROM operational.rights_requests']) await expect(op.query(q)).rejects.toThrow(/permission denied/); await op.end();
  });
  it('an admin finds his steps in his data copy; they stay without his name when he is gone; nobody but an admin', async () => {
    expect((await (await import('../../src/lib/server/rights')).exportData(b.accountId)).dataRequestStepsYouWrote.map((s: { kind: string }) => s.kind)).toContain('note');
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [b.accountId]); const s = (await R.request(a, id))!; expect(s.steps.find((x) => x.kind === 'note')!.by).toBeNull(); expect(s.it.taken).toBeNull();
    for (const role of ['member', 'moderator', 'expert']) { const me = { accountId: a.accountId, role }; for (const f of [R.requests(me), R.request(me, id), R.yearly(me), R.openRequest(me, 'copy', 'letter', ago(1)), R.noteRequest(me, id, 'x'), R.closeRequest(me, id, 'done', 'x')]) await expect(f).rejects.toThrow('forbidden'); }
  });
});
