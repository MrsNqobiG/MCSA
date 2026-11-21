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
import { randomBytes, createCipheriv } from 'node:crypto';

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
  // L626 (session C): a verified expert is listed on A22 only with a professional profile. Synthetic: a profession from the
  // design's own list, a years band, languages; never a registration number.
  for (const [id, profession, langs] of [[expert, 'Psychologist', ['isiZulu', 'English']], [backup, 'Social worker', ['isiXhosa', 'English']]]) {
    await client.query(
      `INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages, source) VALUES ($1, $2, '6–10', $3, 'seed-demo')
       ON CONFLICT (account_id) DO NOTHING`, [id, profession, langs]);
  }
  await mk('Mod_demo', 'moderator');
  await mk('Thabo_demo', 'member');
  await client.query(
    `INSERT INTO operational.on_call (account_id, is_backup) VALUES ($1, false), ($2, true)
     ON CONFLICT (account_id) DO NOTHING`,
    [expert, backup]
  );
  console.log('demo roster seeded (1 on-call, 1 backup)');
  // M3.4: privileged demo accounts carry a second factor. CI/demo only: SEED_MFA_SECRET is a base32
  // TEST secret the e2e suite also knows; it is field-encrypted exactly as the app does it
  // (iv(12) || tag(16) || ct, AES-256-GCM under CLINICAL_FIELD_KEY). Never set in a real deployment.
  if (process.env.SEED_MFA_SECRET && /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '')) {
    const key = Buffer.from(process.env.CLINICAL_FIELD_KEY, 'hex');
    const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', key, iv);
    const enc = Buffer.concat([iv, Buffer.alloc(0), c.update(process.env.SEED_MFA_SECRET, 'utf8'), c.final()]);
    const blob = Buffer.concat([enc.subarray(0, 12), c.getAuthTag(), enc.subarray(12)]);
    await client.query(`UPDATE operational.accounts SET mfa_totp_enc = $1, mfa_enrolled_at = now(), mfa_last_step = NULL WHERE handle IN ('Mod_demo', 'Dr_Mokoena_demo', 'Dr_Ndlovu_demo')`, [blob]);
    console.log('demo staff enrolled with the SEED_MFA_SECRET test secret (CI/demo only)');
  } else {
    console.log('demo staff NOT enrolled in MFA (no SEED_MFA_SECRET / CLINICAL_FIELD_KEY): they will be asked to enrol at first sign-in');
  }
} finally {
  await client.end();
}
