#!/usr/bin/env node
/**
 * deploy-env.mjs — prints (to your terminal only; never writes a file, never commits) the
 * environment the app needs in production, with fresh random secrets and per-store database
 * passwords. Copy the lines into `fly secrets set …` (docs/DEPLOY.md). Run it once; if you run it
 * again you get NEW values — do not mix runs.
 *
 *   node tools/deploy-env.mjs <postgres-host> <database> <owner-user> <owner-password>
 *   node tools/deploy-env.mjs --render <postgres-host> <database>   (Render: no owner credential)
 *
 * The owner credential is the one your Postgres provider gave you; the six store users are
 * CREATED by `node tools/provision-db.mjs` from the PG_URL_* values below (release_command).
 */
import { randomBytes } from 'node:crypto';

// L930: `--render` prints KEY=value lines for Render's "Add from .env" box instead of a `fly secrets set` command.
// L930b: with --render the owner credential is never asked for (render.yaml takes PG_URL_OWNER from the database), and
// any other flag in the first position is refused rather than taken as a host name.
const args = process.argv.slice(2);
const render = args[0] === '--render';
const rest = render ? args.slice(1) : args;
const usage = () => {
  console.error('usage: node tools/deploy-env.mjs <postgres-host> <database> <owner-user> <owner-password>\n       node tools/deploy-env.mjs --render <postgres-host> <database>');
  process.exit(2);
};
// L930c/d: a host or database never starts with '-', so a flag there is refused; '--render' is only ever the first
// argument; an owner user or password may itself start with '-' (base64url), so those two are not scanned
if (rest[0]?.startsWith('-') || rest[1]?.startsWith('-') || rest.includes('--render')) usage();
const [host, db, ownerUser, ownerPass] = rest;
if (!host || !db || (render ? rest.length !== 2 : !ownerUser || !ownerPass || rest.length !== 4)) usage();
const pw = () => randomBytes(18).toString('base64url');
const url = (user, pass) => `postgres://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:5432/${db}?sslmode=require`;
const lines = [
  ['AGE_POLICY', '18_PLUS'],
  ['SESSION_SECRET', randomBytes(32).toString('base64url')],
  ['CLINICAL_FIELD_KEY', randomBytes(32).toString('hex')],
  ...(render ? [] : [['PG_URL_OWNER', url(ownerUser, ownerPass)]]),
  ['PG_URL_OPERATIONAL', url('mcsa_op', pw())],
  ['PG_URL_CLINICAL', url('mcsa_cl', pw())],
  ['PG_URL_ANALYTICS', url('mcsa_an', pw())],
  ['PG_URL_AUDIT', url('mcsa_au', pw())],
  ['PG_URL_CHANNEL', url('mcsa_ch', pw())],
  ['PG_URL_MONITOR', url('mcsa_mon', pw())]
];
if (render) {
  // PG_URL_OWNER is NOT printed: render.yaml takes it from the database (fromDatabase), so it is never typed
  console.log('# Render: paste into the service\'s Environment, "Add from .env". ORIGIN is added once Render gives you the URL.');
  for (const [k, v] of lines) if (k !== 'AGE_POLICY') console.log(`${k}=${v}`); // AGE_POLICY is in render.yaml
} else {
  console.log('# Paste into ONE command (values contain no spaces). ORIGIN is added after `fly launch` gives you the URL.');
  console.log('fly secrets set ' + lines.map(([k, v]) => `${k}='${v}'`).join(' \\\n  '));
}
console.log('\n# CLINICAL_FIELD_KEY is the field-encryption key: losing it makes every check-in and ticket unreadable forever. Keep a copy in your password manager. Never commit any of this.');
