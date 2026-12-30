import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { WHEN } from '../../src/lib/sa-time';
import { randomBytes } from 'node:crypto';

/** F240 (N64) — the breach file: a person decides, nobody is "told" before that, and an incident that may touch men's data can't close half done. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 breach SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('the breach file (Tier 1)', () => {
  let B: typeof import('../../src/lib/server/breach'), I: typeof import('../../src/lib/server/incidents'), owner: pg.Client, me: { accountId: string; role: string };
  const facts = { happened: 'SECRETWORD a list was sent out', stores: ['clinical', 'operational'] as ('clinical' | 'operational')[], men: 'about 12', done: 'we shut it', todo: 'change your passphrase' }, HOUR = 3_600_000;
  const open = async (maybe = true) => { const r = await I.openIncident(me, 'synthetic', new Date(Date.now() - 5 * HOUR)); if (!r.ok) throw new Error('not opened'); if (maybe) await I.sayData(me, r.id, true); return r.id; }, kinds = async (id: string) => (await I.incident(me, id))!.steps.map((s) => s.kind);
  beforeAll(async () => { B = await import('../../src/lib/server/breach'); I = await import('../../src/lib/server/incidents'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); me = { role: 'admin', accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, ['br_' + randomBytes(4).toString('hex')])).rows[0].id }; return async () => { await owner.end(); }; });

  it("only for an incident that may touch men's data; facts first, then a decision, then telling", async () => {
    expect(await B.saveFacts(me, await open(false), facts)).toBe('gone'); const id = await open();
    expect(await B.decide(me, id, true, 'seen')).toBe('facts_first'); expect(await B.told(me, id, 'regulator', new Date())).toBe('decide_first'); expect(await B.sayDelay(me, id, 'x')).toBe('decide_first'); expect(await B.saveFacts(me, id, { ...facts, todo: ' ' })).toBe('bad_words');
    expect(await kinds(id), 'a refusal writes nothing').toEqual(['opened', 'data_maybe']); expect((await owner.query('SELECT 1 FROM operational.breach_files WHERE incident_id = $1', [id])).rowCount).toBe(0);
    expect(await I.closeIncident(me, id, 'a test')).toBe('decide'); expect(await B.saveFacts(me, id, facts)).toBe('ok'); expect(await B.decide(me, id, true, '')).toBe('bad_words'); expect(await B.decide(me, id, true, 'seen by others')).toBe('ok'); expect(await B.decide(me, id, true, 'again')).toBe('same');
    expect(await I.closeIncident(me, id, 'a test')).toBe('tell'); expect(await I.sayData(me, id, false), 'a breach can not be unsaid by a side door').toBe('tell');
    for (const t of [new Date(NaN), new Date(Date.now() + HOUR), new Date(Date.now() - 6 * HOUR)]) expect(await B.told(me, id, 'regulator', t)).toBe('bad_time');
    const first = new Date(Date.now() - HOUR), right = new Date(Date.now() - HOUR / 2); expect(await B.told(me, id, 'regulator', first)).toBe('ok'); expect(await B.told(me, id, 'regulator', first)).toBe('same');
    expect(await B.told(me, id, 'regulator', right)).toBe('ok'); expect((await B.breachFile(me, id))!.regulatorAt).toBe(right.toISOString()); const step = (await I.incident(me, id))!.steps.filter((x) => x.kind === 'regulator_told'); expect(step.map((x) => x.words)).toEqual([null, expect.stringContaining('Before, it said ' + WHEN.format(first))]); // F265: a mistyped time put right expect(await B.decide(me, id, false, 'changed my mind')).toBe('same'); expect(await I.closeIncident(me, id, 'a test')).toBe('tell');
    expect(await B.sayDelay(me, id, 'the police asked us to wait')).toBe('ok'); expect(await I.closeIncident(me, id, 'a test')).toBe('ok'); expect(await B.told(me, id, 'men', new Date())).toBe('gone');
    expect(await kinds(id)).toEqual(['opened', 'data_maybe', 'breach_facts', 'breach_yes', 'regulator_told', 'regulator_told', 'breach_delay', 'closed']);
  });
  it('not a breach: it can close, and a changed mind stays on record', async () => {
    const id = await open(); await B.saveFacts(me, id, facts); await B.decide(me, id, true, 'first'); expect(await B.decide(me, id, false, 'nobody saw it')).toBe('ok'); expect(await I.closeIncident(me, id, 'a test')).toBe('ok'); expect(await kinds(id)).toEqual(['opened', 'data_maybe', 'breach_facts', 'breach_yes', 'breach_no', 'closed']);
  });
  it('two decide at once: both are on record, and the file holds the last one', async () => { const id = await open(); await B.saveFacts(me, id, facts); await Promise.all([B.decide(me, id, true, 'yes'), B.decide(me, id, false, 'no')]); const s = (await kinds(id)).slice(-2); expect((await B.breachFile(me, id))!.decision).toBe(s[1] === 'breach_yes' ? 'breach' : 'no_breach'); expect(new Set(s).size).toBe(2); });
  it('the drafts are filled from the facts, with no gap left; nothing before the facts', async () => {
    const id = await open(), at = (d: string) => d.slice(0, 10); expect(B.drafts((await B.breachFile(me, id))!, at)).toBeNull(); await B.saveFacts(me, id, { ...facts, men: '', stores: [] });
    const d = B.drafts((await B.breachFile(me, id))!, at)!; expect(d.men).toContain('SECRETWORD a list was sent out'); expect(d.regulator).toContain('as far as we know: not known yet'); for (const t of [d.men, d.regulator]) { expect(t).not.toMatch(/[{}]|undefined|null/); expect(t, 'no number that looks like a phone').not.toMatch(/\d[\d ]{8,}/); }
  });
  it('the words are scrambled and never in the log; the file can not be deleted; admins only', async () => {
    const id = await open(); await B.saveFacts(me, id, facts); await B.decide(me, id, true, 'SECRETWORD seen'); expect(JSON.stringify((await owner.query(`SELECT encode(facts_enc, 'escape') || encode(why_enc, 'escape') AS t FROM operational.breach_files WHERE incident_id = $1`, [id])).rows)).not.toContain('SECRETWORD');
    const log = (await owner.query(`SELECT meta::text AS m FROM audit.log WHERE event_type = 'incident.breach' AND meta->>'incident' = $1`, [id])).rows; expect(log).toHaveLength(2); expect(JSON.stringify(log)).not.toContain('SECRETWORD');
    const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect(); await expect(op.query('DELETE FROM operational.breach_files')).rejects.toThrow(/permission denied/); await op.end();
    for (const role of ['member', 'moderator', 'expert']) { const no = { ...me, role }; for (const f of [B.breachFile(no, id), B.packs(no), B.saveFacts(no, id, facts), B.decide(no, id, false, 'x'), B.told(no, id, 'men', new Date()), B.sayDelay(no, id, 'x')]) await expect(f).rejects.toThrow('forbidden'); }
  });
  it('shows what the monitor put aside: its name, since when and the line, never the line itself', async () => {
    await owner.query(`INSERT INTO monitor.evidence_packs (trigger, alert_history, affected_record_ids) VALUES ('containment', '[{"a":1}]', '[{"auditLogId":7},{"other":"SECRETWORD"}]')`); const p = (await B.packs(me)).filter((x) => x.what === 'containment').at(-1)!; expect(p).toMatchObject({ alerts: 1, rows: [7] }); expect(JSON.stringify(p)).not.toContain('SECRETWORD'); await owner.query(`DELETE FROM monitor.evidence_packs WHERE trigger = 'containment'`);
  });
});
