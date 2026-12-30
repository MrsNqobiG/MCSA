import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * AD5/AD6 (resilience addendum v1.1) — the monitor records, a person decides. A net-health alert
 * opens exactly one incident (no duplicates on the next tick); a chain break opens an evidence pack
 * with the first broken row id and a running clock; nothing in either carries content; the monitor
 * still changes no ticket. Real database, monitor credential.
 */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 incidents SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('incidents and evidence packs (Tier 1)', () => {
  let monitor: typeof import('../../src/lib/server/monitor');
  let mon: pg.Pool, op: pg.Pool, cl: pg.Pool;

  beforeAll(async () => {
    monitor = await import('../../src/lib/server/monitor');
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => { await Promise.all([mon.end(), op.end(), cl.end()]); };
  });

  it('a net-health alert opens ONE incident; the next tick adds none; it carries counts only', async () => {
    await mon.query(`DELETE FROM monitor.incidents WHERE detector = 'roster_empty'`);
    const tickets = async () => (await cl.query(`SELECT md5(coalesce(string_agg(id::text || status, ',' ORDER BY id), '')) h FROM clinical.crisis_tickets`)).rows[0].h;
    const before = await tickets();
    await op.query('UPDATE operational.on_call SET active = false');
    try {
      await monitor.monitorTick(new Date());
      await monitor.monitorTick(new Date(Date.now() + 30_000));
      const { rows } = await mon.query(`SELECT * FROM monitor.incidents WHERE detector = 'roster_empty' AND status = 'open'`);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ class: 'net-health', severity: 'page' });
      expect(Object.keys(rows[0].alert_summary).sort()).toEqual(['activeBackup', 'activePrimary', 'required']);
    } finally {
      await op.query('UPDATE operational.on_call SET active = true');
    }
    expect(await tickets()).toBe(before); // recording never touches a ticket
    const status = await monitor.monitorStatus();
    expect(status.incidentsOpen).toBeGreaterThanOrEqual(1);
  });

  // L55: this test makes its OWN break and restores it. Before, it relied on the break the crisis-spine
  // tamper test left behind and silently returned when the chain was intact — so it could pass without
  // ever checking an evidence pack.
  it('a chain break opens an evidence pack with the broken row id and a running clock', async () => {
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    const target = (await owner.query('SELECT id, actor FROM audit.log ORDER BY id DESC LIMIT 1')).rows[0];
    expect(target, 'the audit log has at least one row by now').toBeTruthy();
    await mon.query(`DELETE FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'`);
    await owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update');
    try {
      await owner.query(`UPDATE audit.log SET actor = 'tampered-by-incidents-test' WHERE id = $1`, [target.id]);
      const broken = (await mon.query('SELECT monitor.audit_chain_broken_at() AS id')).rows[0].id;
      expect(broken).not.toBeNull();
      await monitor.monitorTick(new Date());
      await monitor.monitorTick(new Date(Date.now() + 30_000));
      const { rows } = await mon.query(`SELECT * FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken' AND status = 'open'`);
      expect(rows).toHaveLength(1); // one pack, even after a second tick
      expect(rows[0].affected_record_ids).toEqual([{ auditLogId: Number(broken) }]);
      expect(rows[0].containment_actions).toEqual([]);
      expect(JSON.stringify(rows[0])).not.toMatch(/actor|meta|reason|handle|tampered/);
      const status = await monitor.monitorStatus();
      expect(status.evidencePacksOpen).toBeGreaterThanOrEqual(1);
      expect(status.oldestOpenPackSeconds).toBeGreaterThanOrEqual(0);
    } finally {
      await owner.query('UPDATE audit.log SET actor = $2 WHERE id = $1', [target.id, target.actor]);
      await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
      await owner.end();
    }
    expect((await mon.query('SELECT monitor.audit_chain_broken_at() AS id')).rows[0].id).toBeNull(); // restored: intact again
  });

  it('an incident cannot be closed without a guard; a pack cannot be assessed without a person and a decision (database CHECKs)', async () => {
    await expect(mon.query(`UPDATE monitor.incidents SET status = 'closed' WHERE detector = 'roster_empty' AND status = 'open'`)).rejects.toThrow();
    const { rows } = await mon.query(`SELECT id FROM monitor.incidents WHERE detector = 'roster_empty' AND status = 'open' LIMIT 1`);
    if (rows.length) {
      await mon.query(`UPDATE monitor.incidents SET status = 'guarded', guard = 'tests/tier1/incidents.test.ts', ledger_ref = 'L37' WHERE id = $1`, [rows[0].id]);
    }
    await expect(mon.query(`UPDATE monitor.evidence_packs SET status = 'assessed' WHERE status = 'open'`)).rejects.toThrow();
  });

  it('a detector the database refuses twice running opens an incident that names it, and the rest of the round still counts', async () => {
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    await mon.query(`DELETE FROM monitor.incidents WHERE detector = 'detector_blind'`);
    const grants = (await owner.query(`SELECT column_name FROM information_schema.column_privileges WHERE grantee = 'mcsa_mon_role' AND table_schema = 'clinical' AND table_name = 'crisis_tickets' AND privilege_type = 'SELECT'`)).rows.map((r) => r.column_name).join(', ');
    const open = async () => (await mon.query(`SELECT class, alert_summary FROM monitor.incidents WHERE detector = 'detector_blind' AND status = 'open'`)).rows;
    await owner.query('REVOKE ALL ON clinical.crisis_tickets FROM mcsa_mon_role'); await owner.query(`REVOKE SELECT (${grants}) ON clinical.crisis_tickets FROM mcsa_mon_role`);
    try {
      await monitor.monitorTick(new Date()); expect(await open(), 'one bad round is not blindness').toEqual([]);
      await monitor.monitorTick(new Date(Date.now() + 30_000));
      expect(await open()).toEqual([{ class: 'net-health', alert_summary: { blindDetectors: ['tier1_unclaimed'] } }]);
      expect((await monitor.monitorStatus()).lastTickAgeSeconds).toBeLessThan(5);
    } finally { await owner.query(`GRANT SELECT (${grants}) ON clinical.crisis_tickets TO mcsa_mon_role`); await owner.end(); }
    await mon.query(`DELETE FROM monitor.incidents WHERE detector = 'detector_blind'`);
    await monitor.monitorTick(new Date(Date.now() + 60_000)); expect(await open(), 'it runs again').toEqual([]);
  });

  it('the second walk of the log is stopped for taking too long: the alert and the pack are still kept, only the row is missing', async () => {
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('monitor'), real = pool.connect.bind(pool);
    await mon.query(`DELETE FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'`);
    const target = (await owner.query('SELECT id, actor FROM audit.log ORDER BY id DESC LIMIT 1')).rows[0];
    const set = async (actor: string) => { await owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update'); await owner.query('UPDATE audit.log SET actor = $2 WHERE id = $1', [target.id, actor]); await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update'); };
    let walks = 0;
    pool.connect = (async () => { const c = await real(), q = c.query.bind(c) as (...a: unknown[]) => unknown; c.query = ((...a: unknown[]) => (String(a[0]).includes('audit_chain_broken_at') && ++walks === 2 ? q('SELECT 1/0') : q(...a))) as never; return c; }) as never;
    const at = new Date(Date.now() + 90_000);
    try { await set('tampered-by-incidents-test'); await monitor.monitorTick(at); } finally { pool.connect = real as never; await set(target.actor); await owner.end(); }
    expect(walks).toBe(2);
    expect((await mon.query(`SELECT affected_record_ids FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken' AND status = 'open'`)).rows).toEqual([{ affected_record_ids: [] }]);
    expect((await mon.query(`SELECT 1 FROM monitor.alerts WHERE detector = 'audit_chain_broken' AND at = $1`, [at])).rowCount).toBe(1);
    await mon.query(`DELETE FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'`);
  });
});
