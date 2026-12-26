import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/number-checks.v0.json';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

/** AD-08, AD-09 — Tier 1, real database: a person records a check; nothing here can change a number or the help card. */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]);
if (!HAVE_DB) console.error('TIER-1 number-checks SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('checking the numbers', () => {
  let nc: typeof import('../../src/lib/server/number-checks'), op: pg.Pool, owner: pg.Pool, admin: string;
  const c = cfg as { recordBy: string[] };
  const helpline = crisisLines.findIndex((l) => l.name === 'LifeLine'), police = crisisLines.findIndex((l) => l.name === 'Police');
  const ago = (min: number) => new Date(Date.now() - min * 60_000);
  const dial = (over: Partial<Parameters<typeof nc.recordCheck>[0]> = {}) => ({ line: helpline, href: crisisLines[over.line ?? helpline]?.href ?? '', by: admin, role: 'admin', at: ago(5), result: 'as_described', ...over });
  const row = async (i: number) => (await nc.lineList()).find((l) => l.index === i)!;

  beforeAll(async () => {
    nc = await import('../../src/lib/server/number-checks');
    [op, owner] = ['OPERATIONAL', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    const id = await import('../../src/lib/server/identity');
    const r = await id.signUp({ handle: 'C_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    admin = r.accountId;
    await op.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [admin]);
  });
  beforeEach(async () => { c.recordBy = ['admin']; await owner.query('DELETE FROM operational.line_checks'); });
  afterAll(async () => { c.recordBy = ['admin']; await owner.query('DELETE FROM operational.line_checks'); await Promise.all([op, owner].map((p) => p?.end())); });

  it('ships with admins only (operator, 25 Dec); with nobody named, nothing is written', async () => {
    expect(JSON.parse(fs.readFileSync('config/number-checks.v0.json', 'utf8')).recordBy).toEqual(['admin']);
    c.recordBy = [];
    expect(await nc.recordCheck(dial())).toEqual({ ok: false, reason: 'off' });
    c.recordBy = ['admin'];
    expect(await nc.recordCheck(dial({ role: 'moderator' }))).toEqual({ ok: false, reason: 'off' });
    expect((await op.query('SELECT 1 FROM operational.line_checks')).rowCount).toBe(0);
  });
  it('every line is listed, and none is called checked before a person has', async () => {
    const all = await nc.lineList();
    expect(all.map((l) => l.name)).toEqual(crisisLines.map((l) => l.name));
    expect(all.map((l) => l.number)).toEqual(crisisLines.map((l) => l.number));
    expect(all.every((l) => l.state === 'unchecked' && l.last === null)).toBe(true);
  });
  it('police and ambulance: only against the official source, with its name and date; every other line: only dialled', async () => {
    expect(await nc.recordCheck(dial({ line: police }))).toEqual({ ok: false, reason: 'invalid' });
    expect(await nc.recordCheck(dial({ result: 'matches', sourceName: 'synthetic', sourceDate: '2026-12-01' }))).toEqual({ ok: false, reason: 'invalid' });
    const p = { line: police, result: 'matches', sourceName: 'synthetic official page', sourceDate: '2026-12-01' };
    expect(await nc.recordCheck(dial({ ...p, sourceName: ' ' }))).toEqual({ ok: false, reason: 'source_needed' });
    expect(await nc.recordCheck(dial({ ...p, sourceDate: undefined }))).toEqual({ ok: false, reason: 'source_needed' });
    expect(await nc.recordCheck(dial(p))).toEqual({ ok: true });
    expect(await row(police)).toMatchObject({ how: 'official_source', state: 'passed' });
  });
  it('the newest check decides; a failed one says so; the log keeps both', async () => {
    await nc.recordCheck(dial({ at: ago(60) }));
    expect((await row(helpline)).state).toBe('passed');
    await nc.recordCheck(dial({ result: 'no_answer', note: 'synthetic note' }));
    expect(await row(helpline)).toMatchObject({ state: 'failed', last: { result: 'no_answer' } });
    await nc.recordCheck(dial({ at: ago(600) })); // typed in late: older, so it changes nothing
    expect((await row(helpline)).state).toBe('failed');
    expect(await nc.checkLog()).toHaveLength(3);
  });
  it('refuses a time to come and a line that is not on the card', async () => {
    expect(await nc.recordCheck(dial({ at: ago(-10) }))).toEqual({ ok: false, reason: 'invalid' });
    expect(await nc.recordCheck(dial({ at: new Date('x') }))).toEqual({ ok: false, reason: 'invalid' });
    for (const line of [99, -1, 1.5]) expect(await nc.recordCheck(dial({ line }))).toEqual({ ok: false, reason: 'invalid' });
  });
  it('the card changed while the form was open: the check is not kept under another line (review finding 7)', async () => {
    expect(await nc.recordCheck(dial({ href: crisisLines[police].href }))).toEqual({ ok: false, reason: 'changed' });
    expect(await nc.checkLog()).toEqual([]);
  });
  it('a date that does not exist, or is still to come, is refused kindly and what he typed is kept (review finding 8)', async () => {
    const p = { line: police, result: 'matches', sourceName: 'synthetic official page' };
    const tomorrow = new Date(Date.now() + 26 * 3_600_000).toISOString().slice(0, 10);
    for (const sourceDate of ['2026-02-31', '2026-13-01', tomorrow]) expect(await nc.recordCheck(dial({ ...p, sourceDate })), sourceDate).toEqual({ ok: false, reason: 'source_date' });
    const m = await import('../../src/routes/admin/numbers/check/+page.server');
    const post = (form: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(form)) f.set(k, v);
      return (m.actions.default as any)({ locals: { session: { accountId: admin, handle: 'x', role: 'admin', mfaEnrolled: true } }, request: new Request('http://x', { method: 'POST', body: f }) }); };
    const form = { line: String(police), href: crisisLines[police].href, at: '2026-12-01T10:00', result: 'matches', sourceName: p.sourceName, sourceDate: '2026-02-31', note: 'synthetic' };
    expect(await post(form)).toMatchObject({ status: 400, data: { sourceName: p.sourceName, note: 'synthetic', message: expect.stringContaining('date') } });
    expect(await post({ ...form, sourceDate: '2026-11-30', at: '2026-02-31T10:00' })).toMatchObject({ status: 400 });
    expect(await nc.checkLog()).toEqual([]);
  });
  it('a check of an old number never counts for a new one', async () => {
    await owner.query(`INSERT INTO operational.line_checks (line_href, line_name, how, result, checked_at) VALUES ('tel:synthetic-old', 'LifeLine', 'dialled', 'as_described', now() - interval '1 hour')`);
    expect((await row(helpline)).state).toBe('unchecked');
  });
  it('the app cannot change or remove a check, and the check outlives the account', async () => {
    await nc.recordCheck(dial());
    for (const q of [`UPDATE operational.line_checks SET result = 'no_answer'`, 'DELETE FROM operational.line_checks', 'TRUNCATE operational.line_checks']) await expect(op.query(q)).rejects.toMatchObject({ code: '42501' });
    const fk = (await owner.query(`SELECT confdeltype FROM pg_constraint WHERE conrelid = 'operational.line_checks'::regclass AND contype = 'f'`)).rows;
    expect(fk).toEqual([{ confdeltype: 'n' }]);
  });
  it('is in the audit log, without the note; the download is safe to open in a spreadsheet', async () => {
    await nc.recordCheck(dial({ note: '=1+1 "synthetic", note' }));
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    const { rows } = await au.query(`SELECT meta::text AS m FROM audit.log WHERE event_type = 'line.checked' AND actor = $1 ORDER BY at DESC LIMIT 1`, [admin]);
    await au.end();
    expect(rows[0].m).toContain('LifeLine');
    expect(rows[0].m).not.toContain('synthetic');
    expect(nc.toCsv(await nc.checkLog())).toContain(`"'=1+1 ""synthetic"", note"`);
  });
  it('recording changes nothing a man sees: no code in it touches the card, and only admins open the pages', async () => {
    const src = fs.readFileSync('src/lib/server/number-checks.ts', 'utf8');
    expect(src).not.toMatch(/node:fs|writeFile|crisis-card/);
    const a = await import('../../src/routes/admin/numbers/+page.server'), b = await import('../../src/routes/admin/numbers/check/+page.server'), d = await import('../../src/routes/admin/numbers/log/+server');
    for (const role of ['member', 'moderator', 'expert']) for (const fn of [a.load, b.load, b.actions.default, d.GET]) {
      const go = async () => (fn as any)({ locals: { session: { accountId: admin, handle: 'x', role, expertStatus: 'verified', mfaEnrolled: true } }, setHeaders() {}, url: new URL('http://x/?line=0'), request: new Request('http://x', { method: 'POST', body: new FormData() }) });
      await expect(go(), role).rejects.toMatchObject({ status: 403 });
    }
  });
});
