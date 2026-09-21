#!/usr/bin/env node
/**
 * seed-gbv-demo.mjs — GBV addendum G4: "one seeded post must trip G1/G2 so the demo shows
 * the human-review routing end to end".
 *
 * Seeds the FIRST message of every demo thread marked `tripsLexicon` (config/gbv.v0.json)
 * as a real, demo-labelled post by a synthetic account, then runs the SAME pre-sort the
 * server uses (src/lib/lexicon.js) and files the resulting distress-queue item. A reviewer
 * signed in as the demo moderator (tools/seed-demo.mjs) then sees it at /review.
 *
 * Synthetic only (CLAUDE.md ground rule 6); everything is is_demo / source 'seed-demo'.
 * Mirrors src/lib/server/posts.ts createPost() by hand because this is a plain Node script —
 * if that function's rules change, change this too (it is 20 lines, on purpose).
 */
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { presortWith } from '../src/lib/lexicon.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const gbv = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'gbv.v0.json'), 'utf8'));
const lexicon = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'lexicon.v1.json'), 'utf8'));

const { PG_URL_OPERATIONAL, PG_URL_CLINICAL } = process.env;
if (!PG_URL_OPERATIONAL || !PG_URL_CLINICAL) { console.error('PG_URL_OPERATIONAL and PG_URL_CLINICAL are required'); process.exit(1); }
const op = new pg.Client({ connectionString: PG_URL_OPERATIONAL });
const cl = new pg.Client({ connectionString: PG_URL_CLINICAL });
await op.connect(); await cl.connect();

try {
  await op.query(
    `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, source)
     VALUES ($1, $2, $3, $4, $5, 'seed-demo') ON CONFLICT (id) DO NOTHING`,
    [gbv.room.id, gbv.room.name, gbv.room.desc, gbv.room.minors, gbv.room.allowedStickerCategories]
  );
  const hash = await argon2.hash(randomBytes(18).toString('base64url'), { type: argon2.argon2id }); // nobody signs in as this
  const acc = await op.query(
    `INSERT INTO operational.accounts (handle, pass_hash, role, source) VALUES ('GBV_demo_poster', $1, 'member', 'seed-demo')
     ON CONFLICT (lower(handle)) DO UPDATE SET pass_hash = EXCLUDED.pass_hash RETURNING id`,
    [hash]
  );
  const accountId = acc.rows[0].id;

  let queued = 0;
  for (const t of gbv.demoThreads.threads.filter((x) => x.tripsLexicon)) {
    const body = t.messages[0][1];
    const post = await op.query(
      `INSERT INTO operational.posts (account_id, room_id, body, is_demo, source) VALUES ($1, $2, $3, true, 'seed-demo') RETURNING id`,
      [accountId, gbv.room.id, body]
    );
    const all = presortWith(lexicon, body);
    const cats = all.categories.filter((c) => c.startsWith('gbv_'));
    if (!cats.length) { console.error(`thread "${t.persona}" is marked tripsLexicon but matched nothing — fix the config`); process.exit(1); }
    await cl.query(
      `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, legal_open, lexicon_version, source)
       VALUES ($1, $2, 'distress', $3, $4, $5, 'seed-demo')`,
      [post.rows[0].id, accountId, cats, all.legalOpen && cats.includes('gbv_own_behaviour'), lexicon.version]
    );
    queued++;
    console.log(`seeded demo post (${t.persona}) → distress queue [${cats.join(', ')}]`);
  }
  console.log(`done: ${queued} demo review item(s). Sign in as the demo moderator and open /review.`);
} finally {
  await op.end(); await cl.end();
}
