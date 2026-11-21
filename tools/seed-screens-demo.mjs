#!/usr/bin/env node
/**
 * seed-screens-demo.mjs — L627 (session C; operator, 11 Nov: "I wanna demo everything"). Populates session C's features on a
 * DEMO database so they show filled, not empty: one community Fireside ("Night Shift") held by Mod_demo with its own rules,
 * two pins and a weekly Fireside; Thabo_demo's approved request for it and one more waiting; a post there with a sticker;
 * his room settings. Synthetic only (CLAUDE.md ground rule 6): handles from seed-demo.mjs, words written for the demo.
 * Run by tools/demo-db.mjs after seed-demo.mjs; never by the test reset. Idempotent: a second run changes nothing.
 */
import pg from 'pg';

const url = process.env.PG_URL_OPERATIONAL;
if (!url) { console.error('PG_URL_OPERATIONAL not set'); process.exit(1); }
const client = new pg.Client({ connectionString: url });
await client.connect();

const ROOM = 'c-5eed0d3e00'; // a fixed community id (c- + 10 hex), so a re-run finds it
try {
  const ids = Object.fromEntries((await client.query(
    `SELECT handle, id FROM operational.accounts WHERE handle IN ('Mod_demo', 'Thabo_demo') AND source = 'seed-demo'`)).rows.map((r) => [r.handle, r.id]));
  if (!ids.Mod_demo || !ids.Thabo_demo) throw new Error('run tools/seed-demo.mjs first (Mod_demo and Thabo_demo are needed)');
  const mod = ids.Mod_demo, thabo = ids.Thabo_demo;

  await client.query('BEGIN');
  await client.query(
    `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, tier, adults_only, held_by, community)
     VALUES ($1, 'Night Shift', 'For men who work while others sleep.', true, NULL, false, 'open', false, $2, true)
     ON CONFLICT (id) DO NOTHING`, [ROOM, mod]);
  // his request that opened it (approved, with the moderator's note), and one still waiting
  const req = async (name, purpose, status, roomId) => {
    const have = await client.query(`SELECT 1 FROM operational.fireside_requests WHERE account_id = $1 AND name = $2`, [thabo, name]);
    if (have.rowCount) return;
    await client.query(
      `INSERT INTO operational.fireside_requests (account_id, name, purpose, language, status, reason, decided_by, decided_at, room_id, source)
       VALUES ($1, $2, $3, 'English', $4, $5, $6, $7, $8, 'seed-screens-demo')`,
      [thabo, name, purpose, status, status === 'approved' ? 'Clear purpose. Opening it now (demo).' : null, status === 'approved' ? mod : null, status === 'approved' ? new Date() : null, roomId]);
  };
  await req('Night Shift', 'I work nights and want men who get it (demo).', 'approved', ROOM);
  await req('New Dads', 'For men with a baby under one (demo).', 'requested', null);

  await client.query(
    `INSERT INTO operational.room_rules (room_id, rules, updated_by, source) VALUES ($1, $2, $3, 'seed-screens-demo') ON CONFLICT (room_id) DO NOTHING`,
    [ROOM, ['Be kind.', 'Nights are hard; say so.', 'Keep what you hear inside this room.'], mod]);
  await client.query(
    `INSERT INTO operational.fireside_rituals (room_id, weekday, time, questions, updated_by, source) VALUES ($1, 0, '19:00', $2, $3, 'seed-screens-demo') ON CONFLICT (room_id) DO NOTHING`,
    [ROOM, ['What went well on your shifts this week?', 'What was hard?', 'What will you try next week?'], mod]);

  // Thabo is in the room, shows it on his profile, and has said one thing there
  await client.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [ROOM, thabo]);
  await client.query(
    `INSERT INTO operational.room_prefs (account_id, room_id, notify, mood_ring, show_on_profile, source) VALUES ($1, $2, true, false, true, 'seed-screens-demo')
     ON CONFLICT (account_id, room_id) DO NOTHING`, [thabo, ROOM]);
  let post = (await client.query(`SELECT id FROM operational.posts WHERE room_id = $1 AND account_id = $2 AND source = 'seed-screens-demo'`, [ROOM, thabo])).rows[0]?.id;
  if (!post) {
    post = (await client.query(
      `INSERT INTO operational.posts (account_id, room_id, body, visibility, source) VALUES ($1, $2, $3, 'public', 'seed-screens-demo') RETURNING id`,
      [thabo, ROOM, 'First week of nights. The quiet at three in the morning is the hardest part (demo).'])).rows[0].id;
  }
  await client.query(
    `INSERT INTO operational.post_stickers (post_id, account_id, category, number, source) VALUES ($1, $2, 'I’m with you', 2, 'seed-screens-demo') ON CONFLICT (post_id, account_id) DO NOTHING`,
    [post, mod]);
  // two pins: his post, and a titled resource (no link)
  const pins = (await client.query(`SELECT count(*)::int n FROM operational.room_pins WHERE room_id = $1`, [ROOM])).rows[0].n;
  if (pins === 0) {
    await client.query(`INSERT INTO operational.room_pins (room_id, post_id, pinned_by, source) VALUES ($1, $2, $3, 'seed-screens-demo')`, [ROOM, post, mod]);
    await client.query(`INSERT INTO operational.room_pins (room_id, title, pinned_by, source) VALUES ($1, 'Sleeping in the day: what helps (demo)', $2, 'seed-screens-demo')`, [ROOM, mod]);
  }
  await client.query('COMMIT');
  console.log('session C demo content seeded: Night Shift (held by Mod_demo), rules, 2 pins, weekly Fireside, 2 requests, 1 post with a sticker, room settings');
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('seed-screens-demo failed: ' + (e instanceof Error ? e.message : e));
  process.exitCode = 1;
} finally {
  await client.end();
}
