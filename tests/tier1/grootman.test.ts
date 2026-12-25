import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L433 — Grootman mentorship and goal co-signing (post-demo workstream 3; operator 11 Nov: grootman design approved,
 * goal sharing opt-in only). Written first, real database. The guarantees:
 *  - a goal is shared only with his explicit consent, recorded first, and the DATABASE refuses the share without it;
 *  - "stop sharing" deletes the server copy and records the withdrawal;
 *  - a grootman reads ONLY his own men's shares;
 *  - the share holds the goal words field-encrypted (not readable in the raw row);
 *  - account deletion removes the shares (s24); the export includes them (s23);
 *  - provenance columns on every row.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('grootman mentorship and goal co-signing', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'G_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { id: res.accountId, handle };
  };
  /** make `grootman` the grootman of `member` (the real roster is an ops task; the demo seeds it directly) */
  const mentor = async (memberId: string, grootmanId: string) =>
    (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2) RETURNING id`, [memberId, grootmanId])).rows[0].id;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('a share needs his consent; the database refuses one without it', async () => {
    const man = await join(), groot = await join();
    const ment = await mentor(man.id, groot.id);
    // no consent → refused at the DB (the trigger), proving no code path can skip consent
    await expect(op.query(
      `INSERT INTO operational.goal_shares (mentorship_id, member_id, consent_record_id, title_enc, step_enc)
       SELECT $1, $2, c.id, '\\x00', '\\x00' FROM operational.consent_records c WHERE c.account_id = $2 AND c.purpose = 'app_experience' LIMIT 1`,
      [ment, man.id])
    ).rejects.toThrow(/consent/i);
    // shareGoal refuses without his yes
    expect(await gm.shareGoal(man.id, { title: 'Walk daily', step: 'before work', daysShowedUp: 3, consented: false })).toEqual({ ok: false, reason: 'consent' });
    expect((await gm.sharedForGrootman(groot.id)).length).toBe(0);
  });

  it('with consent the goal is shared, field-encrypted, and the grootman can read and co-sign it', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'SECRETGOAL phone-free time', step: 'after supper', daysShowedUp: 4, consented: true });
    expect(r.ok).toBe(true);
    // the raw row holds no plaintext
    const raw = (await op.query(`SELECT title_enc, step_enc FROM operational.goal_shares WHERE member_id = $1`, [man.id])).rows[0];
    expect(raw.title_enc.toString('latin1')).not.toContain('SECRETGOAL');
    // the grootman reads it, decrypted
    const seen = await gm.sharedForGrootman(groot.id);
    expect(seen.map((s) => s.title)).toContain('SECRETGOAL phone-free time');
    expect(seen[0].daysShowedUp).toBe(4);
    expect(seen[0].cosignedAt).toBeNull();
    // consent was recorded granted, before the share
    const con = (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id`, [man.id])).rows;
    expect(con.at(-1)?.granted).toBe(true);
    // co-sign
    expect(await gm.answerShare(groot.id, (r as { shareId: string }).shareId, { as: 'cosigned' })).toEqual({ ok: true });
    expect((await gm.sharedForGrootman(groot.id))[0].cosignedAt).not.toBeNull();
    // suggest one line, encrypted
    expect(await gm.answerShare(groot.id, (r as { shareId: string }).shareId, { as: 'tweak', line: 'Try the weekend too' })).toEqual({ ok: true });
    expect((await gm.mySharedGoals(man.id))[0].tweak).toBe('Try the weekend too');
  });

  it('a grootman sees only his own men; another grootman sees nothing', async () => {
    const man = await join(), groot = await join(), stranger = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Budget', step: 'Sunday', daysShowedUp: 1, consented: true });
    expect((await gm.sharedForGrootman(stranger.id)).length).toBe(0);
    // the stranger cannot co-sign another grootman's man's goal
    const share = (await gm.sharedForGrootman(groot.id))[0];
    expect(await gm.answerShare(stranger.id, share.shareId, { as: 'cosigned' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await gm.answerShare(stranger.id, share.shareId, { as: 'tweak', line: 'nope' })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('F154: a goal shared with an earlier grootman is not said to be with the new one, and can be shared again with him', async () => {
    const man = await join(), first = await join(), second = await join(), g = { title: 'Fix the roof', step: 'Saturday', daysShowedUp: 0, consented: true };
    await mentor(man.id, first.id);
    await gm.shareGoal(man.id, g);
    expect((await gm.mySharedGoals(man.id)).map((s) => s.by)).toEqual([first.handle]);
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1`, [man.id]);
    expect((await gm.mySharedGoals(man.id)).map((s) => s.by), 'he still sees it, so he can take it back').toEqual([null]);
    await mentor(man.id, second.id);
    expect((await gm.mySharedGoals(man.id)).map((s) => s.by)).toEqual([null]);
    expect(await gm.sharedForGrootman(second.id)).toEqual([]);
    expect(await gm.shareGoal(man.id, g)).toMatchObject({ ok: true });
    expect((await gm.sharedForGrootman(second.id)).map((s) => s.title)).toEqual(['Fix the roof']);
    expect((await gm.mySharedGoals(man.id)).map((s) => s.by), 'one copy, with the man he has now').toEqual([second.handle]);
  });

  it('stop sharing deletes the server copy and records the withdrawal; only his own', async () => {
    const man = await join(), groot = await join(), other = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'Call dad', step: 'Friday', daysShowedUp: 0, consented: true });
    const shareId = (r as { shareId: string }).shareId;
    expect(await gm.stopSharing(other.id, shareId)).toBe(false); // not his
    expect(await gm.stopSharing(man.id, shareId)).toBe(true);
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE id = $1`, [shareId])).rowCount).toBe(0);
    const con = (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id`, [man.id])).rows;
    expect(con.at(-1)?.granted).toBe(false);
  });

  it('account deletion removes the shares and the mentorship (s24)', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Water', step: 'morning', daysShowedUp: 2, consented: true });
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [man.id]);
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE member_id = $1`, [man.id])).rowCount).toBe(0);
    expect((await op.query(`SELECT 1 FROM operational.mentorship WHERE member_id = $1`, [man.id])).rowCount).toBe(0);
  });

  it('the s23 export includes his shared goals and his grootman', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Learn welding', step: 'Saturday', daysShowedUp: 5, consented: true });
    const ex = await rights.exportData(man.id); // through the real s23 endpoint, not the helper
    expect(ex.grootman.grootman).toBe(groot.handle);
    expect(ex.grootman.sharedGoals.map((s) => s.title)).toContain('Learn welding');
  });

  it('every row carries provenance columns', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Sleep', step: 'bed by 10', daysShowedUp: 1, consented: true });
    for (const t of ['mentorship', 'goal_shares']) {
      const cols = (await op.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = $1`, [t])).rows.map((r: { column_name: string }) => r.column_name);
      for (const p of ['source', 'captured_at', 'derived_from', 'pipeline_version']) expect(cols, `${t}.${p}`).toContain(p);
    }
  });

  // F144 (GM-19 to GM-22, N117): a grootman can step aside, and the man is told whatever the answer is
  const news = async (who: string) => (await op.query(`SELECT text, why FROM operational.notifications WHERE account_id = $1 ORDER BY created_at, id`, [who])).rows as { text: string; why: string }[];
  const share = async (man: string, title: string) => {
    const r = await gm.shareGoal(man, { title, step: 'When Sunday comes, I will call.', daysShowedUp: 2, consented: true });
    if (!r.ok) throw new Error(r.reason);
    return r.shareId;
  };

  it('he can pass: his alone, once, never after a co-sign or a suggestion; nothing about it can change after', async () => {
    const man = await join(), groot = await join(), stranger = await join();
    await mentor(man.id, groot.id); await mentor((await join()).id, stranger.id);
    const id1 = await share(man.id, 'Call my father');
    expect(await gm.answerShare(stranger.id, id1, { as: 'declined' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await gm.answerShare(man.id, id1, { as: 'declined' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await gm.answerShare(groot.id, id1, { as: 'declined' })).toEqual({ ok: true });
    for (const a of [{ as: 'declined' }, { as: 'cosigned' }, { as: 'tweak', line: 'Try Saturday' }] as const)
      expect(await gm.answerShare(groot.id, id1, a)).toEqual({ ok: false, reason: 'answered' });
    expect((await gm.mySharedGoals(man.id))[0]).toMatchObject({ cosignedAt: null, tweak: null, by: groot.handle });
    expect((await gm.mySharedGoals(man.id))[0].declinedAt).not.toBeNull();

    const id2 = await share(man.id, 'Save a little'), id3 = await share(man.id, 'Read more');
    expect(await gm.answerShare(groot.id, id2, { as: 'cosigned' })).toEqual({ ok: true });
    expect(await gm.answerShare(groot.id, id2, { as: 'declined' })).toEqual({ ok: false, reason: 'answered' });
    expect(await gm.answerShare(groot.id, id3, { as: 'tweak', line: '  ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await gm.answerShare(groot.id, id3, { as: 'tweak', line: 'Ten pages' })).toEqual({ ok: true });
    expect(await gm.answerShare(groot.id, id3, { as: 'tweak', line: 'Twenty pages' })).toEqual({ ok: false, reason: 'answered' });
    expect(await gm.answerShare(groot.id, id3, { as: 'declined' })).toEqual({ ok: false, reason: 'answered' });
    expect((await gm.mySharedGoals(man.id)).find((s) => s.title === 'Read more')?.tweak).toBe('Ten pages');
    // the database keeps it too: never both
    await expect(op.query(`UPDATE operational.goal_shares SET declined_at = now() WHERE id = $1`, [id2])).rejects.toThrow(/goal_shares_one_answer/);
  });

  it('one he passed on no longer waits for him, on his list or his count', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const a = await share(man.id, 'Fix the gate'); await share(man.id, 'Paint the wall');
    expect((await gm.myMen(groot.id))[0]).toMatchObject({ sharedGoals: 2, toCosign: 2 });
    expect((await gm.sharedForGrootman(groot.id)).map((s) => s.title).sort()).toEqual(['Fix the gate', 'Paint the wall']);
    await gm.answerShare(groot.id, a, { as: 'declined' });
    expect((await gm.myMen(groot.id))[0]).toMatchObject({ sharedGoals: 1, toCosign: 1 });
    expect((await gm.sharedForGrootman(groot.id)).map((s) => s.title)).toEqual(['Paint the wall']);
  });

  it('both men are told, by handle only, never a word of the goal or the suggestion', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const a = await share(man.id, 'SECRETGOAL one'), b = await share(man.id, 'SECRETGOAL two'), c = await share(man.id, 'SECRETGOAL three');
    await share(man.id, 'SECRETGOAL one'); // sent twice: the same share, told once
    await expect.poll(async () => (await news(groot.id)).filter((n) => n.why === 'grootAsked').length).toBe(3);
    await gm.answerShare(groot.id, a, { as: 'cosigned' }); await gm.answerShare(groot.id, b, { as: 'tweak', line: 'SECRETLINE' }); await gm.answerShare(groot.id, c, { as: 'declined' });
    await expect.poll(async () => (await news(man.id)).filter((n) => n.why === 'backAnswer').map((n) => n.text).sort()).toEqual([
      `${groot.handle} can't co-sign this one. Your Plan carries on.`, `${groot.handle} co-signed your Plan.`, `${groot.handle} suggested a small change to your Plan.`].sort());
    expect(JSON.stringify([await news(man.id), await news(groot.id)])).not.toMatch(/SECRET/);
  });

  it('after a pass the same grootman is not asked again about that goal, until the man takes it back; a new grootman can be', async () => {
    const man = await join(), first = await join(), second = await join();
    const m1 = await mentor(man.id, first.id);
    const id1 = await share(man.id, 'Learn to weld');
    await gm.answerShare(first.id, id1, { as: 'declined' });
    expect(await gm.shareGoal(man.id, { title: 'Learn to weld', step: 'x', daysShowedUp: 0, consented: true })).toEqual({ ok: false, reason: 'passed' });
    // the pairing ends (an operations task today) and he is paired with another man: the old copy goes, the new man is asked
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m1]);
    expect((await gm.mySharedGoals(man.id))[0].by).toBeNull(); // never the new man's name on the old man's answer
    await mentor(man.id, second.id);
    expect((await gm.mySharedGoals(man.id))[0].by).toBeNull();
    await share(man.id, 'Learn to weld');
    expect(await gm.mySharedGoals(man.id)).toMatchObject([{ by: second.handle, declinedAt: null }]);
    expect((await gm.sharedForGrootman(second.id)).length).toBe(1);
  });

  it('s23: his pass is in the man\'s copy; the lines the grootman wrote are in the grootman\'s, without the goal', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const a = await share(man.id, 'SECRETGOAL a'), b = await share(man.id, 'SECRETGOAL b');
    await gm.answerShare(groot.id, a, { as: 'declined' }); await gm.answerShare(groot.id, b, { as: 'tweak', line: 'Start smaller' });
    expect((await rights.exportData(man.id)).grootman.sharedGoals.find((s) => s.title === 'SECRETGOAL a')?.declinedAt).not.toBeNull();
    const his = (await rights.exportData(groot.id)).grootman;
    expect(his.answersGiven).toHaveLength(2);
    expect(his.answersGiven.map((x) => x.suggestion)).toContain('Start smaller');
    expect(JSON.stringify(his)).not.toContain('SECRETGOAL');
  });
});
