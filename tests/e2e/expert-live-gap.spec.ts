import { test, expect } from '@playwright/test';
import pg from 'pg';
import { signInAsSyntheticExpert } from './targets';

/**
 * L970: the gap between the expert's list and the first word of its live stream. A request saved late, so that it does not look
 * newer than the newest on the list, and another claimed in the same moment: as many wait as before. The banner must still speak.
 * And when only a claim happened, it must not.
 */
const BANNER = '[data-host="live-banner"]', ARRIVED = 'A help request has arrived';

for (const late of [true, false]) test(late ? 'one is saved late and another is claimed before the stream answers: the banner speaks' : 'only a claim before the stream answers: the banner stays quiet', async ({ browser }) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const ex = await ctx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const url = process.env.PG_URL_CLINICAL ?? '', name = url && new URL(url).pathname.slice(1);
  if (!name.includes('test') && !(process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa')) throw new Error(`refused: "${name}" is not a throwaway test database`);
  const slow = new pg.Client({ connectionString: url }), db = new pg.Client({ connectionString: url });
  await slow.connect(); await db.connect();
  const add = async (c: pg.Client) => (await c.query(`INSERT INTO clinical.crisis_tickets (source, severity_tier) VALUES ('help', 1) RETURNING id`)).rows[0].id as string;
  const ids: string[] = [];
  try {
    for (let list = 1; ; list++) {
      if (late) { await slow.query('BEGIN'); ids.push(await add(slow)); }
      const other = await add(db); ids.push(other);
      let go = () => {}; const held = new Promise<void>((r) => { go = r; });
      await ex.route('**/expert/stream', async (r) => { await held; await r.continue(); }, { times: 1 });
      const before = (await db.query('SELECT count(*)::int n FROM clinical.crisis_tickets')).rows[0].n;
      await ex.goto('/expert');
      if (late) await slow.query('COMMIT');
      await db.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [other]);
      go();
      await expect(ex.locator(BANNER)).toHaveAttribute('data-state', 'live', { timeout: 15_000 });
      if (late) { await expect(ex.locator(BANNER)).toContainText(ARRIVED); break; }
      if (!(await ex.locator(BANNER).innerText()).includes(ARRIVED)) break;
      // it spoke: only right if a spec beside this one really sent a request meanwhile
      expect((await db.query('SELECT count(*)::int n FROM clinical.crisis_tickets')).rows[0].n, 'the banner spoke, so a request really came in').toBeGreaterThan(before);
      expect(list, 'quiet when only a claim happened').toBeLessThan(6);
    }
  } finally {
    await slow.end();
    await db.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]);
    await db.end();
  }
  await ctx.close();
});
