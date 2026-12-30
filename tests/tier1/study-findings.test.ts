import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F272 (ST-14). Real database. Only a man who is in a study sees what it found; two admins stand behind the words; nothing about fewer than ten men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 study findings SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('what a study found', () => {
  let T: typeof import('../../src/lib/server/studies'), F: typeof import('../../src/lib/server/study-findings'), db: pg.Client; type Me = { accountId: string; role: string }; let a: Me, b: Me, q: string;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`sf_${randomBytes(5).toString('hex')}`, role])).rows[0].id });
  const study = async (men: number) => {
    const r = await T.startStudy(a, 'B', 'Findings made-up study'); if (!r.ok) throw new Error(r.reason); await T.saveStudy(a, r.id, 1, { title: 'Findings made-up study', about: 'Sleep.', collects: 'Answers.', ethicsBy: 'Made-up committee', ethicsRef: 'X' }); await letterRead(a, b, r.id); expect(await T.openStudy(b, r.id, 2, 'Read it.')).toEqual({ ok: true });
    const who = await Promise.all(Array.from({ length: men }, () => one())); for (const m of who) expect(await T.answerStudy(m, r.id, null, true, 2)).toEqual({ ok: true }); return { id: r.id, who };
  };
  const w = (x = {}) => ({ quarter: q, found: 'Most men slept badly in the week of exams.', did: 'The quiet hours start earlier.', ...x });
  beforeAll(async () => {
    [T, F] = [await import('../../src/lib/server/studies'), await import('../../src/lib/server/study-findings')]; db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')]; q = F.quarters()[0];
    return async () => { await db.query(`DELETE FROM operational.studies WHERE title = 'Findings made-up study'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sf\\_%'`); await db.end(); };
  });

  it('a man sees it only once a second admin has shown it, only for a study he is in, and not after he has left', async () => {
    const { id, who } = await study(10), out = await one(); expect(await F.writeFinding(a, id, w())).toEqual({ ok: true }); const f = (await F.findingsOf(a, id))[0]; expect((await F.helpedBy(who[0].accountId))[0].findings).toEqual([]);
    expect(await F.showFinding(a, id, f.id, true)).toEqual({ ok: false, reason: 'yours' }); expect(await F.showFinding(b, id, f.id, false)).toEqual({ ok: false, reason: 'not_sure' }); expect(await F.showFinding(b, id, f.id, true)).toEqual({ ok: true });
    expect((await F.helpedBy(who[0].accountId))[0]).toEqual({ id, title: 'Findings made-up study', closed: false, findings: [w()] }); expect(await F.helpedBy(out.accountId)).toEqual([]);
    await T.leaveStudy(who[0], id, null); expect(await F.helpedBy(who[0].accountId)).toEqual([]); expect(await F.dropFinding(a, id, f.id)).toBe(true); expect((await F.helpedBy(who[1].accountId))[0].findings).toEqual([]);
  });
  it('not while fewer than ten men are in the study, and a count under ten is refused in figures and in words', async () => {
    const { id } = await study(9); for (const found of ['Only 3 men slept well.', 'Seven of the men slept well.', 'It was one man.']) expect(await F.writeFinding(a, id, w({ found }))).toEqual({ ok: false, reason: 'small' });
    expect(await F.writeFinding(a, id, w({ did: 'About 40 men asked for 3 changes.' }))).toEqual({ ok: true }); expect(await F.showFinding(b, id, (await F.findingsOf(b, id))[0].id, true)).toEqual({ ok: false, reason: 'few' });
  });
  it('only admins write, show, read or take away; one note a quarter; never on a draft; nothing that leads out', async () => {
    const { id, who } = await study(1); for (const m of [who[0], await one('moderator'), await one('expert'), { ...who[0], role: 'admin' }]) { expect(await F.writeFinding(m, id, w())).toEqual({ ok: false, reason: 'forbidden' }); expect(await F.showFinding(m, id, id, true)).toEqual({ ok: false, reason: 'forbidden' }); expect(await F.dropFinding(m, id, id)).toBe(false); await expect(F.findingsOf(m, id)).rejects.toThrow('forbidden'); }
    expect(await F.writeFinding(a, id, w({ found: ' ' }))).toEqual({ ok: false, reason: 'missing' }); expect(await F.writeFinding(a, id, w({ quarter: '2019-Q1' }))).toEqual({ ok: false, reason: 'quarter' }); expect(await F.writeFinding(a, id, w({ did: 'See www.example.org' }))).toEqual({ ok: false, reason: 'leads_out' });
    const both = await Promise.all([F.writeFinding(a, id, w()), F.writeFinding(b, id, w())]); expect(both.filter((x) => x.ok)).toHaveLength(1); expect(both.find((x) => !x.ok)).toEqual({ ok: false, reason: 'twice' });
    const d = await T.startStudy(a, 'B', 'Findings made-up study'); if (d.ok) expect(await F.writeFinding(a, d.id, w())).toEqual({ ok: false, reason: 'gone' });
  });
  it('the quarter is South Africa\'s', () => { expect(F.quarters(new Date('2026-12-31T22:30:00Z'))).toEqual(['2027-Q1', '2026-Q4', '2026-Q3', '2026-Q2']); });
});
