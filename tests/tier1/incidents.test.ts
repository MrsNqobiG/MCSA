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

  it('a chain break opens an evidence pack with the broken row id and a running clock (only if the chain is broken in this database)', async () => {
    const broken = (await mon.query('SELECT monitor.audit_chain_broken_at() AS id')).rows[0].id;
    if (broken === null) { console.log('chain intact in this run — evidence-pack assertion not exercised (the tamper test lives in crisis-spine)'); return; }
    await mon.query(`DELETE FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'`);
    await monitor.monitorTick(new Date());
    await monitor.monitorTick(new Date(Date.now() + 30_000));
    const { rows } = await mon.query(`SELECT * FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken' AND status = 'open'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].affected_record_ids).toEqual([{ auditLogId: Number(broken) }]);
    expect(rows[0].containment_actions).toEqual([]);
    expect(JSON.stringify(rows[0])).not.toMatch(/actor|meta|reason|handle/);
    const status = await monitor.monitorStatus();
    expect(status.evidencePacksOpen).toBeGreaterThanOrEqual(1);
    expect(status.oldestOpenPackSeconds).toBeGreaterThanOrEqual(0);
  });

  it('an incident cannot be closed without a guard; a pack cannot be assessed without a person and a decision (database CHECKs)', async () => {
    await expect(mon.query(`UPDATE monitor.incidents SET status = 'closed' WHERE detector = 'roster_empty' AND status = 'open'`)).rejects.toThrow();
    const { rows } = await mon.query(`SELECT id FROM monitor.incidents WHERE detector = 'roster_empty' AND status = 'open' LIMIT 1`);
    if (rows.length) {
      await mon.query(`UPDATE monitor.incidents SET status = 'guarded', guard = 'tests/tier1/incidents.test.ts', ledger_ref = 'L37' WHERE id = $1`, [rows[0].id]);
    }
    await expect(mon.query(`UPDATE monitor.evidence_packs SET status = 'assessed' WHERE status = 'open'`)).rejects.toThrow();
  });
});
