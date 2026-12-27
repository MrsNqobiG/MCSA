import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F361 (PR-48, PR-49, BM-33, BM-34) — a professional asks for journal entries; the man picks, says no, or stops it. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 journal-share SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('journal entries a professional asks for (Tier 1)', () => {
  let j: typeof import('../../src/lib/server/journal-share'), n: typeof import('../../src/lib/server/notifications'), log: typeof import('../../src/lib/server/access-log'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const handle = 'js_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; ids.push(id); return { id, handle }; };
  const book = async (man: string, pro: string) => owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() - interval '1 day', 'confirmed')`, [man, pro]);
  const care = async () => { const [man, pro] = [await one('member'), await one('expert', 'verified')]; await book(man.id, pro.id); return { man, pro }; };
  const E = (text: string) => ({ at: '2026-12-20T08:00:00.000Z', prompt: null, text });
  const sent = async (man: { id: string }, pro: { id: string }, text: string) => { expect(await j.askJournal(pro.id, man.id, 'to see how your weeks went')).toEqual({ ok: true }); expect(await j.sendEntries(man.id, (await j.myShare(man.id)).asks[0].id, [E(text)])).toEqual({ ok: true }); return (await j.shareDesk(pro.id)).copies[0].id; };
  const mayAskAgain = (pro: string) => owner.query(`ALTER TABLE clinical.journal_asks DISABLE TRIGGER journal_ask_rules; UPDATE clinical.journal_asks SET asked_at = asked_at - interval '31 days' WHERE pro_ref = '${pro}'; ALTER TABLE clinical.journal_asks ENABLE TRIGGER journal_ask_rules`);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [j, n, log, rights] = await Promise.all([import('../../src/lib/server/journal-share'), import('../../src/lib/server/notifications'), import('../../src/lib/server/access-log'), import('../../src/lib/server/rights')]); });
  afterAll(async () => { await owner.query('DELETE FROM clinical.journal_asks WHERE man_ref = ANY($1::uuid[]) OR pro_ref = ANY($1::uuid[])', [ids]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])', [ids]); await owner.end(); });

  it('asked only in his care, once, also at the same moment; no word of why reaches a notice or the log', async () => {
    const { man, pro } = await care(), [stranger, groot] = [await one('expert', 'verified'), await one('member')];
    for (const p of [stranger, groot]) expect(await j.askJournal(p.id, man.id, 'x')).toEqual({ ok: false, reason: 'none' });
    for (const w of ['  ', 'x'.repeat(201)]) expect(await j.askJournal(pro.id, man.id, w)).toEqual({ ok: false, reason: 'empty' });
    const three = await Promise.all([1, 2, 3].map(() => j.askJournal(pro.id, man.id, 'the red dog weeks'))); expect(three.filter((r) => r.ok)).toHaveLength(1);
    expect((await j.shareDesk(pro.id)).men).toMatchObject([{ man: man.id, state: 'asked' }]); expect((await j.myShare(man.id)).asks).toMatchObject([{ by: pro.handle, why: 'the red dog weeks' }]);
    await expect.poll(async () => (await n.listNotifications(man.id)).map((x) => x.why)).toContain('journalAsked');
    for (const t of [await n.listNotifications(man.id), (await owner.query('SELECT meta FROM audit.log WHERE actor = $1', [pro.id])).rows, (await owner.query('SELECT why_enc FROM clinical.journal_asks WHERE pro_ref = $1', [pro.id])).rows[0].why_enc.toString('latin1')]) expect(JSON.stringify(t)).not.toContain('red dog');
  });

  it('no thanks: no reason asked, he hears it, and he waits before he may ask again', async () => {
    const { man, pro } = await care(); await j.askJournal(pro.id, man.id, 'x'); const id = (await j.myShare(man.id)).asks[0].id;
    expect(await j.sayNo(pro.id, id)).toEqual({ ok: false, reason: 'none' }); expect(await j.sayNo(man.id, id)).toEqual({ ok: true }); expect(await j.sayNo(man.id, id)).toEqual({ ok: false, reason: 'none' }); expect(await j.sendEntries(man.id, id, [E('late')])).toEqual({ ok: false, reason: 'none' });
    expect((await j.shareDesk(pro.id)).men[0]).toMatchObject({ state: 'wait', saidNo: true }); expect(await j.askJournal(pro.id, man.id, 'again')).toEqual({ ok: false, reason: 'not_now' });
    await mayAskAgain(pro.id); expect(await j.askJournal(pro.id, man.id, 'again')).toEqual({ ok: true });
  });

  it('he sends one: sealed, for that professional only, logged before it opens, and he sees that it was opened', async () => {
    const { man, pro } = await care(), other = await one('expert', 'verified'); await book(man.id, other.id); const text = 'my brother phoned ' + randomBytes(3).toString('hex'), id = await sent(man, pro, text);
    expect((await owner.query('SELECT body_enc FROM clinical.journal_copies WHERE id = $1', [id])).rows[0].body_enc.toString('latin1')).not.toContain('brother');
    expect((await owner.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'journal_share'`, [man.id])).rows).toEqual([{ granted: true }]);
    expect(await j.openCopy(other.id, id)).toEqual({ ok: false, reason: 'none' }); expect((await j.shareDesk(other.id)).copies).toEqual([]);
    expect(await j.openCopy(pro.id, id)).toEqual({ ok: true, handle: man.handle, sent: [E(text)] }); expect((await log.accessLogFor(man.id)).map((l) => l.what)).toContain('journal_copy');
    expect(JSON.stringify((await rights.exportData(man.id)).journalEntriesYouSent)).toContain(text); expect(JSON.stringify(await rights.exportData(pro.id))).not.toContain(text);
    await expect(owner.query('UPDATE clinical.journal_copies SET entries = 2 WHERE id = $1', [id])).rejects.toThrow(/never changes/);
    await owner.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE member_account_id = $1 AND expert_account_id = $2`, [man.id, pro.id]); expect(await j.openCopy(pro.id, id)).toEqual({ ok: false, reason: 'none' });
  });

  it('nothing, too many or too long: not sent, and nothing is recorded', async () => {
    const { man, pro } = await care(); await j.askJournal(pro.id, man.id, 'x'); const id = (await j.myShare(man.id)).asks[0].id;
    for (const bad of [[], [E('  ')], Array.from({ length: 11 }, () => E('x')), [E('x'.repeat(6001))]]) expect(await j.sendEntries(man.id, id, bad)).toEqual({ ok: false, reason: 'empty' });
    expect((await owner.query(`SELECT 1 FROM operational.consent_records WHERE account_id = $1 AND purpose = 'journal_share'`, [man.id])).rowCount).toBe(0);
    const twice = await Promise.all([j.sendEntries(man.id, id, [E('a')]), j.sendEntries(man.id, id, [E('a')])]); expect(twice.filter((r) => r.ok)).toHaveLength(1); expect((await j.myShare(man.id)).sent).toHaveLength(1);
  });

  it('he stops: closed at once and nobody may ask; a new yes lets them ask, but never opens the old copy', async () => {
    const { man, pro } = await care(), id = await sent(man, pro, 'one'); await mayAskAgain(pro.id); expect(await j.askJournal(pro.id, man.id, 'more')).toEqual({ ok: true }); const ask = (await j.myShare(man.id)).asks[0].id;
    await j.mayAsk(man.id, false); expect(await j.openCopy(pro.id, id)).toEqual({ ok: false, reason: 'none' }); expect(await j.shareDesk(pro.id)).toMatchObject({ copies: [], men: [{ state: 'stopped' }] });
    expect(await j.askJournal(pro.id, man.id, 'x')).toEqual({ ok: false, reason: 'not_now' }); expect(await j.sendEntries(man.id, ask, [E('two')])).toEqual({ ok: false, reason: 'none' }); expect((await j.myShare(man.id))).toMatchObject({ stopped: true, asks: [], sent: [{ open: false, entries: [{ text: 'one' }] }] });
    await j.mayAsk(man.id, true); expect((await j.shareDesk(pro.id)).copies).toEqual([]); expect(await j.openCopy(pro.id, id)).toEqual({ ok: false, reason: 'none' });
    expect(await j.sendEntries(man.id, ask, [E('two')])).toEqual({ ok: true }); expect((await j.shareDesk(pro.id)).copies).toHaveLength(1);
    await j.forgetJournalShare(man.id); expect((await owner.query('SELECT 1 FROM clinical.journal_asks WHERE man_ref = $1 UNION ALL SELECT 1 FROM clinical.journal_copies WHERE man_ref = $1', [man.id])).rowCount).toBe(0);
  });
});
