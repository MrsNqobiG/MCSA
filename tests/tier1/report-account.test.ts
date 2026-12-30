import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F218 (PR-54) — a professional gives his side of a report: only his, once, while it is open; and nothing tells him who reported it. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 report-account SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)("a professional's side of a report (Tier 1)", () => {
  let sides: typeof import('../../src/lib/server/report-account'), rep: typeof import('../../src/lib/server/reports'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  const account = async (role = 'member') => { const handle = 'ra_' + randomBytes(4).toString('hex');
    return { handle, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const setUp = async (role = 'expert') => { const [man, pro, mod] = [await account(), await account(role), await account('moderator')];
    expect((await rep.fileReport(man.accountId, { kind: 'member', ref: pro.handle, reason: 'synthetic secret reason' })).ok).toBe(true);
    return { man, pro, mod, id: (await owner.query('SELECT id FROM operational.reports WHERE reporter_account_id = $1', [man.accountId])).rows[0].id as string }; };
  const told = async (who: string) => (await owner.query('SELECT text, why FROM operational.notifications WHERE account_id = $1 ORDER BY created_at', [who])).rows;
  beforeAll(async () => {
    [sides, rep, rights] = await Promise.all([import('../../src/lib/server/report-account'), import('../../src/lib/server/reports'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });

  it('asked by a moderator in his own words, answered once, kept encrypted; the reporter is nowhere in what he gets', async () => {
    const { man, pro, mod, id } = await setUp(), other = await account('expert');
    for (const [who, words, reason] of [[man, 'x', 'forbidden'], [other, 'x', 'forbidden'], [pro, 'x', 'forbidden'], [mod, '  ', 'bad_request'], [mod, 'x'.repeat(301), 'bad_request'], [mod, `What happened with ${man.handle.toUpperCase()}?`, 'names_him']] as const)
      expect(await sides.askHisSide(who, id, words), reason).toEqual({ ok: false, reason });
    expect(await Promise.all([sides.askHisSide(mod, id, 'Did you write to a man outside MCSA?'), sides.askHisSide(mod, id, 'Did you write to a man outside MCSA?')])).toEqual(expect.arrayContaining([{ ok: true }, { ok: false, reason: 'already' }]));
    await expect.poll(() => told(pro.accountId)).toEqual([{ text: 'The team wants to hear your side of something. Open this to read it and to answer.', why: 'side_asked' }]);
    const [mine] = await sides.mySides(pro.accountId); expect(mine).toMatchObject({ what: 'Did you write to a man outside MCSA?', state: 'waiting', answer: null, changed: null });
    const his = JSON.stringify([mine, (await rights.exportData(pro.accountId)).reportsYouWereAskedAbout]); for (const s of [man.handle, man.accountId, id, 'secret reason', mod.handle]) expect(his).not.toContain(s);
    expect(await sides.mySides(other.accountId)).toEqual([]); expect(await sides.giveMySide(other.accountId, mine.id, 'not mine')).toEqual({ ok: false, reason: 'closed' });
    expect(await sides.giveMySide(pro.accountId, mine.id, ' ')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await sides.giveMySide(pro.accountId, mine.id, 'I never did.')).toEqual({ ok: true }); expect(await sides.giveMySide(pro.accountId, mine.id, 'I never did.')).toEqual({ ok: true }); // the answer got lost: the same yes
    expect(await sides.giveMySide(pro.accountId, mine.id, 'Something else')).toEqual({ ok: false, reason: 'given' });
    expect(await sides.hisSide(id)).toMatchObject({ what: 'Did you write to a man outside MCSA?', answer: 'I never did.' });
    const raw = (await owner.query('SELECT what_enc, answer_enc FROM operational.report_accounts WHERE report_id = $1', [id])).rows[0]; expect(raw.what_enc.includes('outside MCSA')).toBe(false); expect(raw.answer_enc.includes('never did')).toBe(false);
    await expect.poll(async () => (await owner.query(`SELECT event_type, actor, meta FROM audit.log WHERE meta->>'reportId' = $1 ORDER BY id`, [id])).rows.map((r) => r.event_type)).toEqual(expect.arrayContaining(['report.side_asked', 'report.side_given']));
    expect((await told(mod.accountId)).at(-1)).toEqual({ text: 'A professional has answered what the team asked.', why: 'side_given' });
  });

  it('F478: the moderator who asked has left: the moderators of today are told that he answered', async () => {
    const { pro, mod, id } = await setUp(), now = await account('moderator'), boss = await account('admin'); expect(await sides.askHisSide(mod, id, 'Tell us what happened.')).toEqual({ ok: true });
    await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [mod.accountId]); expect(await sides.giveMySide(pro.accountId, (await sides.mySides(pro.accountId))[0].id, 'I never did.')).toEqual({ ok: true });
    const heard = async (who: string) => (await told(who)).filter((t) => t.why.startsWith('side_given')); await expect.poll(() => heard(now.accountId)).toEqual([{ text: 'A professional has answered what the team asked.', why: 'side_given_team' }]);
    expect(await heard(mod.accountId)).toEqual([]); expect(await heard(boss.accountId)).toEqual([]);
  });

  it('his verified mark stays up while a report is open and after it is closed with nothing in it; it goes only when an admin takes his role away (operator, 25 Dec)', async () => {
    const { pro, mod, id } = await setUp(), admin = await account('admin'), ex = await import('../../src/lib/server/experts'), gone = await import('../../src/lib/server/role-removal');
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [pro.accountId]); await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages, registration_number_enc, submitted_at) VALUES ($1, 'Social worker', '2-5', '{English}', '\\x00', now())`, [pro.accountId]);
    const mark = async () => (await owner.query(`SELECT expert_status FROM operational.accounts WHERE id = $1`, [pro.accountId])).rows[0].expert_status === 'verified' && (await ex.listVerifiedExperts()).some((e) => e.handle === pro.handle && e.verified);
    expect(await mark()).toBe(true); expect(await sides.askHisSide(mod, id, 'Tell us what happened.')).toEqual({ ok: true }); expect(await mark()).toBe(true);
    expect(await sides.giveMySide(pro.accountId, (await sides.mySides(pro.accountId))[0].id, 'I never did.')).toEqual({ ok: true }); expect(await mark()).toBe(true);
    expect(await rep.decideReport(mod, id, 'kept', 'nothing in it')).toEqual({ ok: true }); expect(await mark()).toBe(true);
    expect(await gone.takeRoleAway(admin, pro.accountId, 'expert', 'synthetic: a man could be in danger')).toEqual({ ok: true }); expect(await mark()).toBe(false);
  });

  it('decided first: he can answer no more and is told it is over; a man who is not a professional is never asked; nobody asks about himself', async () => {
    const { pro, mod, id } = await setUp(); expect(await sides.askHisSide(mod, id, 'Tell us what happened.')).toEqual({ ok: true });
    expect(await rep.decideReport(mod, id, 'kept', 'nothing in it')).toEqual({ ok: true });
    const [mine] = await sides.mySides(pro.accountId); expect(mine).toMatchObject({ state: 'closed', changed: false }); expect(await sides.giveMySide(pro.accountId, mine.id, 'too late')).toEqual({ ok: false, reason: 'closed' });
    await expect.poll(async () => (await told(pro.accountId)).at(-1)?.text).toBe('The team has finished with what they asked you about. Open this to read it.');
    const plain = await setUp('member'); expect(await sides.askHisSide(plain.mod, plain.id, 'Tell us.')).toEqual({ ok: false, reason: 'not_a_professional' });
    const self = await setUp('admin'); expect(await sides.askHisSide(self.pro, self.id, 'Tell us.')).toEqual({ ok: false, reason: 'own' });
  });

  it('F356: his post is taken down over it: he is told that something changed, on the page where he can ask somebody else to look again', async () => {
    const [man, pro, mod] = [await account(), await account('expert'), await account('moderator')], posts = await import('../../src/lib/server/posts'), notices = await import('../../src/lib/server/notices');
    const p = await posts.createPost({ accountId: pro.accountId, roomId: 'father', body: 'synthetic: a post by a professional' }); const ref = (p as { postId: string }).postId;
    expect((await rep.fileReport(man.accountId, { kind: 'post', ref, reason: 'synthetic' })).ok).toBe(true); const id = (await owner.query('SELECT id FROM operational.reports WHERE reporter_account_id = $1', [man.accountId])).rows[0].id as string;
    expect(await sides.askHisSide(mod, id, 'Why did you write this?')).toEqual({ ok: true });
    expect(await rep.decideReport(mod, id, 'removed', 'synthetic note', { rule: 'other', toHim: 'synthetic: why' })).toEqual({ ok: true });
    expect((await sides.mySides(pro.accountId))[0]).toMatchObject({ state: 'closed', changed: true }); expect((await notices.myNotices(pro.accountId)).length).toBe(1);
  });

  it('the man who reported it deletes his account: his report goes, and what the professional was asked stays with him, closed', async () => {
    const { man, pro, mod, id } = await setUp(); await sides.askHisSide(mod, id, 'Tell us what happened.');
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [man.accountId]);
    expect(await sides.mySides(pro.accountId)).toEqual([expect.objectContaining({ what: 'Tell us what happened.', state: 'closed', changed: null })]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [pro.accountId]); expect((await owner.query('SELECT 1 FROM operational.report_accounts WHERE account_id = $1', [pro.accountId])).rowCount).toBe(0);
  });
});
