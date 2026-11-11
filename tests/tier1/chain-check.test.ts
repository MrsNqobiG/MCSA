import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

/**
 * L351 (post-demo prompt, workstream 6 item 2; screen N73 "Audit chain verify"): an admin presses "Check the chain"
 * and sees intact or broken, how many entries were checked, and when it was last checked. "Intact" means nothing
 * written was changed, not that nothing is missing (Resilience LF). The result carries no entry's content.
 * Written before the implementation. Real database. The tamper cases restore the row and the guard trigger in
 * finally AND in afterAll, and refuse to start on a chain that is already broken (another run's leftover). Files run one
 * at a time (vite.config.ts fileParallelism: false) and tests in a file in order, so no other suite writes during a tamper.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 chain-check SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('audit chain check for admins (Tier 1)', () => {
  let chain: typeof import('../../src/lib/server/chain-check');
  let au: pg.Pool;
  let owner: pg.Client;
  const admin = { accountId: randomUUID(), role: 'admin' };
  const checks = async (actor: string) => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'audit.chain_checked' AND actor = $1`, [actor])).rows[0].n as number;

  beforeAll(async () => {
    chain = await import('../../src/lib/server/chain-check');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
    expect((await owner.query('SELECT audit.verify_chain() AS b')).rows[0].b, 'the chain was already broken before this file ran').toBeNull();
  });
  afterAll(async () => {
    await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
    await owner.end();
    await au.end();
  });
  beforeEach(() => chain._resetForTests());

  it('intact: every entry is checked, the press is logged after, and the last check is kept', async () => {
    const before = (await au.query(`SELECT count(*)::int n FROM audit.log`)).rows[0].n;
    const r = await chain.checkChain(admin);
    expect(r.state).toBe('intact');
    expect(r.brokenAt).toBeNull();
    expect(r.rowsChecked).toBe(before); // one snapshot: what existed when the walk began, nothing more
    const logged = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'audit.chain_checked' AND actor = $1 ORDER BY chain_seq DESC LIMIT 1`, [admin.accountId])).rows[0];
    expect(logged.meta).toMatchObject({ intact: true, rows: r.rowsChecked, shared: false });
    const last = await chain.lastCheck();
    expect(last).toEqual({ at: r.checkedAt, intact: true, rows: r.rowsChecked });
  });

  const tamper = async (set: string, value: unknown, id: string, original: unknown, col: string, run: () => Promise<void>) => {
    try {
      await owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update');
      await owner.query(`UPDATE audit.log SET ${set} = $2 WHERE id = $1`, [id, value]);
      await run();
    } finally {
      await owner.query(`UPDATE audit.log SET ${col} = $2 WHERE id = $1`, [id, original]);
      await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
    }
  };

  it('a changed entry is reported broken at that entry, with no content; put back, intact again', async () => {
    const marker = 'chain-check-secret-' + randomUUID();
    await au.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', ['system', 'test.chaincheck', JSON.stringify({ marker })]);
    const row = (await owner.query(`SELECT id, chain_seq, meta FROM audit.log WHERE meta->>'marker' = $1`, [marker])).rows[0];
    await tamper('meta', '{"marker":"tampered"}', row.id, row.meta, 'meta', async () => {
      const r = await chain.checkChain(admin);
      expect(r.state).toBe('broken');
      expect(String(r.brokenAt)).toBe(String(row.id));
      expect(r.rowsChecked).toBe(Number(row.chain_seq)); // walked up to and including the changed entry
      const text = JSON.stringify(r) + JSON.stringify(await chain.lastCheck());
      expect(text).not.toContain('tampered');
      expect(text).not.toContain(marker);
      expect((await chain.lastCheck())?.intact).toBe(false);
    });
    chain._resetForTests();
    expect((await chain.checkChain(admin)).state).toBe('intact');
  });

  it('a gap in the chain order counts the entries actually walked, not the broken row\'s own number', async () => {
    const tag = randomUUID();
    for (const i of [1, 2]) await au.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', ['system', 'test.chaingap', JSON.stringify({ tag, i })]);
    const [a, b] = (await owner.query(`SELECT id, chain_seq FROM audit.log WHERE meta->>'tag' = $1 ORDER BY chain_seq`, [tag])).rows;
    const k = Number(a.chain_seq);
    // move the first one far ahead: the walk expects k next, finds k+1 there, and stops at that row (the k-th walked).
    // The walk alone, with no log entry: an entry written now would chain onto the moved row and break the chain for real.
    await tamper('chain_seq', k + 1_000_000, a.id, k, 'chain_seq', async () => {
      const r = await chain._walkForTests();
      expect(r.state).toBe('broken');
      expect(String(r.brokenAt)).toBe(String(b.id));
      expect(r.rowsChecked).toBe(k);
    });
    chain._resetForTests();
    expect((await chain.checkChain(admin)).state).toBe('intact');
  });

  it('two admins pressing at once share one walk, and each press is logged by its own admin', async () => {
    const a1 = { accountId: randomUUID(), role: 'admin' };
    const a2 = { accountId: randomUUID(), role: 'admin' };
    const [r1, r2] = await Promise.all([chain.checkChain(a1), chain.checkChain(a2)]);
    expect(r1.checkedAt).toBe(r2.checkedAt); // one walk
    expect(await checks(a1.accountId)).toBe(1);
    expect(await checks(a2.accountId)).toBe(1);
    const shared = (await au.query(`SELECT meta->>'shared' AS s FROM audit.log WHERE event_type = 'audit.chain_checked' AND actor = ANY($1)`, [[a1.accountId, a2.accountId]])).rows.map((r) => r.s).sort();
    expect(shared).toEqual(['false', 'true']);
    // within the cooldown a third press reuses the result (logged, shared); after it, a new walk runs
    const r3 = await chain.checkChain(a1);
    expect(r3.checkedAt).toBe(r1.checkedAt);
    chain._resetForTests();
    const r4 = await chain.checkChain(a1);
    expect(r4.checkedAt).not.toBe(r1.checkedAt);
    expect(await checks(a1.accountId)).toBe(3);
  });

  it('only admins reach the page and its action, through authz.ts; the page states what "intact" means', () => {
    const strip = (f: string) => fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const server = strip('src/routes/admin/chain/+page.server.ts');
    expect(server).toMatch(/load: PageServerLoad = async \([^)]*\) => \{\s*requireStaff\(locals, \['admin'\]/);
    expect(server).toMatch(/check: async \([^)]*\) => \{\s*const me = requireStaff\(locals, \['admin'\]/);
    const page = fs.readFileSync('src/routes/admin/chain/+page.svelte', 'utf8');
    expect(page).toContain('Intact means nothing written was changed. It does not mean nothing is missing.');
  });
});
