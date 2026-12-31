// L1009 (Tier 1) — a view must not carry one store's data to another store's login. Each view is planted inside a
// transaction that is always undone, so no other test and no other login ever sees it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { readsThroughViews } from '../../scripts/audit/lib/store-views.mjs';

const STORES = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'];
const login = (schema: string) => decodeURIComponent(new URL(process.env[`PG_URL_${schema.toUpperCase()}`]!).username);

describe('reads across stores through a view (Tier 1)', () => {
  let owner: pg.Client;
  const logins = STORES.map((schema) => ({ schema, user: login(schema) })), clinical = login('clinical');
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); });
  afterAll(() => owner.end());
  const planted = async (...sql: string[]) => {
    await owner.query('BEGIN');
    try {
      for (const s of sql) await owner.query(s);
      return (await readsThroughViews(owner, STORES, logins)).filter((v) => v.user === clinical);
    } finally { await owner.query('ROLLBACK'); }
  };

  it('the only one there is: the monitor reads its cut of the audit log', async () => {
    expect(await readsThroughViews(owner, STORES, logins)).toEqual([{ user: login('monitor'), view: 'monitor.audit_events', reads: 'audit.log' }]);
  });
  it('finds usernames given to the clinical login, straight or through a second view', async () => {
    const reads = 'operational.accounts', one = 'CREATE VIEW clinical.planted AS SELECT handle FROM operational.accounts';
    expect(await planted(one)).toEqual([{ user: clinical, view: 'clinical.planted', reads }]); // no GRANT needed: new relations in a store are open to its login
    expect(await planted(one, 'CREATE VIEW clinical.second AS SELECT handle FROM clinical.planted', `REVOKE ALL ON clinical.planted FROM mcsa_cl_role`))
      .toEqual([{ user: clinical, view: 'clinical.second', reads }]);
  });
  it('finds one in public, one column at a time, and a materialised one', async () => {
    const view = 'public.planted', reads = 'operational.posts';
    expect(await planted(`CREATE VIEW ${view} AS SELECT id, body FROM ${reads}`, `GRANT SELECT (body) ON ${view} TO "${clinical}"`)).toEqual([{ user: clinical, view, reads }]);
    expect(await planted(`CREATE MATERIALIZED VIEW ${view} AS SELECT id FROM ${reads}`, `GRANT SELECT ON ${view} TO "${clinical}"`)).toEqual([{ user: clinical, view, reads }]);
  });
  it('leaves a view alone that stays in its own store, or that the login cannot read', async () => {
    expect(await planted('CREATE VIEW clinical.planted AS SELECT id FROM clinical.crisis_tickets')).toEqual([]);
    expect(await planted('CREATE VIEW public.planted AS SELECT id FROM operational.accounts')).toEqual([]);
  });
});
