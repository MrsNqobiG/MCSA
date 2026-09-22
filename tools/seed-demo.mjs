#!/usr/bin/env node
/**
 * seed-demo.mjs — synthetic demo accounts ONLY (CLAUDE.md ground rule 6: no real
 * person's content, number, or identity). Creates one expert (on-call), one backup
 * expert, one moderator, one member — handles drawn from the mock-up's synthetic
 * PEOPLE where sensible. Passphrases are printed once; demo surfaces carry the
 * demo banner. The on-call roster being demo-configured is Appendix blind spot #11.
 */
import pg from 'pg';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';

const url = process.env.PG_URL_OPERATIONAL;
if (!url) { console.error('PG_URL_OPERATIONAL not set'); process.exit(1); }
const client = new pg.Client({ connectionString: url });
await client.connect();

const mk = async (handle, role, expertStatus = 'none') => {
  // CI/demo only: a known passphrase for the demo moderator so the e2e suite can sign in as
  // Mod_demo through the real /signin form (M6). Never set in a real deployment.
  const passphrase = handle === 'Mod_demo' && process.env.SEED_MOD_PASSPHRASE ? process.env.SEED_MOD_PASSPHRASE : randomBytes(9).toString('base64url');
  const hash = await argon2.hash(passphrase);
  const { rows } = await client.query(
    `INSERT INTO operational.accounts (handle, pass_hash, role, expert_status, source)
     VALUES ($1, $2, $3, $4, 'seed-demo')
     ON CONFLICT (lower(handle)) DO UPDATE SET pass_hash = EXCLUDED.pass_hash
     RETURNING id`,
    [handle, hash, role, expertStatus]
  );
  console.log(`${handle} (${role}): passphrase ${passphrase}`);
  return rows[0].id;
};

try {
  const expert = await mk('Dr_Mokoena_demo', 'expert', 'verified');
  const backup = await mk('Dr_Ndlovu_demo', 'expert', 'verified');
  await mk('Mod_demo', 'moderator');
  await mk('Thabo_demo', 'member');
  await client.query(
    `INSERT INTO operational.on_call (account_id, is_backup) VALUES ($1, false), ($2, true)
     ON CONFLICT (account_id) DO NOTHING`,
    [expert, backup]
  );
  console.log('demo roster seeded (1 on-call, 1 backup)');
} finally {
  await client.end();
}
