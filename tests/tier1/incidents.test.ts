import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F237 (N63) — the incident record: nothing is closed without a guard, no step is ever changed, the words are scrambled and never in the log. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 incidents SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('the incident record (Tier 1)', () => {
  let I: typeof import('../../src/lib/server/incidents'), owner: pg.Client, a: { accountId: string; role: string }, b: typeof a, hb: string, id: string;
  const person = async (role: string) => { const h = 'in_' + randomBytes(4).toString('hex'); return { h, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [h, role])).rows[0].id as string }; };
  beforeAll(async () => {
    I = await import('../../src/lib/server/incidents'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    const x = await person('admin'), y = await person('admin'); a = { accountId: x.id, role: 'admin' }; b = { accountId: y.id, role: 'admin' }; hb = y.h; return async () => { await owner.end(); };
  });
  it('one admin opens it: he leads, the other admins are told, and it counts on the admin page', async () => {
    const before = await I.incidentsOpen();
    expect(await I.openIncident(a, '  ', new Date())).toEqual({ ok: false, reason: 'bad_words' }); expect(await I.openIncident(a, 'x', new Date(Date.now() + 3_600_000))).toEqual({ ok: false, reason: 'bad_time' });
    const r = await I.openIncident(a, 'SECRETWORD alerts are late', new Date(Date.now() - 600_000)); expect(r.ok).toBe(true); id = (r as { id: string }).id;
    const got = (await I.incident(b, id))!; expect(got.it).toMatchObject({ title: 'SECRETWORD alerts are late', data: 'unknown', closed: null, ops: null }); expect(got.steps.map((s) => s.kind)).toEqual(['opened']); expect(await I.incidentsOpen()).toBe(before + 1);
    const n = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await n.listNotifications(b.accountId)).map((x) => x.why)).toContain('incidentOpened'); expect(JSON.stringify(await n.listNotifications(b.accountId))).not.toContain('SECRETWORD');
  });
  it('it can\'t be closed before somebody says if men\'s data is touched, nor without what stops it now', async () => {
    expect(await I.closeIncident(a, id, 'tests/x.test.ts')).toBe('say_data'); expect(await I.sayData(b, id, true)).toBe('ok'); expect(await I.sayData(b, id, true)).toBe('same');
    expect(await I.closeIncident(a, id, '   ')).toBe('bad_words'); expect((await I.incident(a, id))!.it.closed).toBeNull();
    expect(await I.addNote(b, id, 'SECRETWORD queue restarted')).toBe('ok'); expect(await I.giveRole(a, id, 'ops', hb.toUpperCase())).toBe('ok'); const man = await person('member'); expect(await I.giveRole(a, id, 'ops', man.h)).toBe('no_such');
    expect(await I.closeIncident(a, id, 'tests/x.test.ts'), 'may touch men\'s data: decide first (F240)').toBe('decide'); expect(await I.sayData(b, id, false)).toBe('ok');
    expect(await I.closeIncident(a, id, 'tests/x.test.ts')).toBe('ok'); expect(await I.addNote(a, id, 'late')).toBe('gone');
    expect((await I.incident(a, id))!.it).toMatchObject({ guard: 'tests/x.test.ts', ops: hb, data: 'no' }); expect(await I.reopenIncident(b, id, 'it came back')).toBe('ok'); expect(await I.reopenIncident(b, id, 'again')).toBe('gone');
    expect((await I.incident(a, id))!.steps.map((s) => s.kind)).toEqual(['opened', 'data_maybe', 'note', 'ops', 'data_no', 'closed', 'reopened']);
  });
  it('two who close it at once: one close', async () => {
    const r = await Promise.all([I.closeIncident(a, id, 'one'), I.closeIncident(b, id, 'two')]); expect(r.sort()).toEqual(['gone', 'ok']); expect((await I.incident(a, id))!.steps.filter((s) => s.kind === 'closed')).toHaveLength(2);
  });
  it('the words are scrambled in the store and never in the log, and no step can be changed or taken out', async () => {
    expect(JSON.stringify((await owner.query(`SELECT encode(title_enc, 'escape') AS t FROM operational.incidents WHERE id = $1`, [id])).rows)).not.toContain('SECRETWORD');
    const log = (await owner.query(`SELECT meta::text AS m FROM audit.log WHERE event_type LIKE 'incident.%' AND meta->>'incident' = $1`, [id])).rows; expect(log.length).toBeGreaterThan(5); expect(JSON.stringify(log)).not.toMatch(/SECRETWORD|came back/);
    const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect();
    for (const q of [`UPDATE operational.incident_steps SET kind = 'note'`, 'DELETE FROM operational.incident_steps', 'DELETE FROM operational.incidents']) await expect(op.query(q)).rejects.toThrow(/permission denied/); await op.end();
  });
  it('his steps are in his data copy, and stay without his name when his account is gone', async () => {
    expect((await (await import('../../src/lib/server/rights')).exportData(b.accountId)).incidentStepsYouWrote.map((s: { kind: string }) => s.kind)).toContain('note');
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [b.accountId]); const s = (await I.incident(a, id))!; expect(s.steps.find((x) => x.kind === 'note')!.by).toBeNull(); expect(s.it.ops).toBeNull();
  });
  it('nobody but an admin', async () => { for (const role of ['member', 'moderator', 'expert']) { const me = { accountId: a.accountId, role }; for (const f of [I.incidents(me), I.incident(me, id), I.openIncident(me, 'x', new Date()), I.addNote(me, id, 'x'), I.sayData(me, id, false), I.closeIncident(me, id, 'x')]) await expect(f).rejects.toThrow('forbidden'); } });
});
