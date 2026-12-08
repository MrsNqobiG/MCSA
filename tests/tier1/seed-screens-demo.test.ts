import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { spawnSync } from 'node:child_process';

/**
 * L627 (session C; operator, 11 Nov, relayed by session B: "I wanna demo everything"): a demo database shows session C's
 * features populated, not empty. tools/seed-screens-demo.mjs runs only from tools/demo-db.mjs (demo databases), never in a
 * test reset. Synthetic only. Here it runs twice against this test database (which holds seed-demo's accounts) to prove
 * what it writes, and that a second run changes nothing.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
const run = () => spawnSync(process.execPath, ['tools/seed-screens-demo.mjs'], { env: process.env, encoding: 'utf8' });

if (!HAVE_DB) console.error('TIER-1 seed-screens-demo SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('demo seed for session C features', () => {
  let owner: pg.Pool;
  const one = async (sql: string, p: unknown[] = []) => (await owner.query(sql, p)).rows;
  beforeAll(async () => {
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    const r1 = run();
    expect(r1.status, r1.stderr).toBe(0);
    const r2 = run(); // idempotent
    expect(r2.status, r2.stderr).toBe(0);
    return async () => { await owner.end(); };
  });

  it('an open community Fireside held by Mod_demo, with its own rules, two pins and a weekly Fireside', async () => {
    const [room] = await one(`SELECT r.id, r.name, r.tier, r.community, a.handle FROM operational.rooms r JOIN operational.accounts a ON a.id = r.held_by WHERE r.name = 'Night Shift'`);
    expect(room).toMatchObject({ tier: 'open', community: true, handle: 'Mod_demo' });
    expect(room.id).toMatch(/^c-[0-9a-f]{10}$/);
    expect((await one(`SELECT cardinality(rules) n FROM operational.room_rules WHERE room_id = $1`, [room.id]))[0].n).toBeGreaterThanOrEqual(3);
    expect((await one(`SELECT count(*)::int n FROM operational.room_pins WHERE room_id = $1`, [room.id]))[0].n).toBe(2);
    expect((await one(`SELECT cardinality(questions) n FROM operational.fireside_rituals WHERE room_id = $1`, [room.id]))[0].n).toBe(3);
  });

  it('a waiting request, an approved one, a post with a sticker, and his room settings: once each after two runs', async () => {
    expect((await one(`SELECT status, count(*)::int n FROM operational.fireside_requests q JOIN operational.accounts a ON a.id = q.account_id WHERE a.handle = 'Thabo_demo' GROUP BY status ORDER BY status`)))
      .toEqual([{ status: 'approved', n: 1 }, { status: 'requested', n: 1 }]);
    expect((await one(`SELECT count(*)::int n FROM operational.post_stickers s JOIN operational.posts p ON p.id = s.post_id JOIN operational.rooms r ON r.id = p.room_id WHERE r.name = 'Night Shift'`))[0].n).toBe(1);
    expect((await one(`SELECT count(*)::int n FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id WHERE r.name = 'Night Shift'`))[0].n).toBe(1);
    expect((await one(`SELECT show_on_profile FROM operational.room_prefs p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id WHERE a.handle = 'Thabo_demo' AND r.name = 'Night Shift'`))).toEqual([{ show_on_profile: true }]);
  });

  it('only demo databases run it: demo-db.mjs calls it, the test reset does not', async () => {
    const fs = await import('node:fs');
    expect(fs.readFileSync('tools/demo-db.mjs', 'utf8')).toContain("'tools/seed-screens-demo.mjs'");
    expect(fs.readFileSync('scripts/dev/env.sh', 'utf8')).not.toContain('seed-screens-demo');
  });
});
