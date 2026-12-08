#!/usr/bin/env node
/**
 * deploy-env.mjs — prints (to your terminal only; never writes a file, never commits) the
 * environment the app needs in production, with fresh random secrets and per-store database
 * passwords. Type each line into the Render dashboard (docs/DEPLOY.md). Run it once; if you run it
 * again you get NEW values — do not mix runs.
 *
 *   node tools/deploy-env.mjs <postgres-host> <database> <owner-user> <owner-password>
 *
 * The owner credential is the one your Postgres provider gave you; the six store users are
 * CREATED by `node tools/provision-db.mjs` from the PG_URL_* values below (the pre-deploy command).
 */
import { randomBytes } from 'node:crypto';

const [host, db, ownerUser, ownerPass] = process.argv.slice(2);
if (!host || !db || !ownerUser || !ownerPass) {
  console.error('usage: node tools/deploy-env.mjs <postgres-host> <database> <owner-user> <owner-password>');
  process.exit(2);
}
const pw = () => randomBytes(18).toString('base64url');
const url = (user, pass) => `postgres://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:5432/${db}?sslmode=require`;
const lines = [
  ['AGE_POLICY', '18_PLUS'],
  ['SESSION_SECRET', randomBytes(32).toString('base64url')],
  ['CLINICAL_FIELD_KEY', randomBytes(32).toString('hex')],
  ['PG_URL_OWNER', url(ownerUser, ownerPass)],
  ['PG_URL_OPERATIONAL', url('mcsa_op', pw())],
  ['PG_URL_CLINICAL', url('mcsa_cl', pw())],
  ['PG_URL_ANALYTICS', url('mcsa_an', pw())],
  ['PG_URL_AUDIT', url('mcsa_au', pw())],
  ['PG_URL_CHANNEL', url('mcsa_ch', pw())],
  ['PG_URL_MONITOR', url('mcsa_mon', pw())]
];
console.log('# One KEY=value per line, for the Render dashboard. PG_URL_OWNER and AGE_POLICY are set by render.yaml; ORIGIN is the public URL.');
console.log(lines.filter(([k]) => k !== 'PG_URL_OWNER' && k !== 'AGE_POLICY').map(([k, v]) => `${k}=${v}`).join('\n'));
console.log('\n# CLINICAL_FIELD_KEY is the field-encryption key: losing it makes every check-in and ticket unreadable forever. Keep a copy in your password manager. Never commit any of this.');
