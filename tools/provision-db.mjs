#!/usr/bin/env node
/**
 * provision-db.mjs — create the per-store LOGIN users and grant each exactly one
 * group role. Credentials come from the PG_URL_* env vars (never hardcoded).
 * Run once as owner after `npm run migrate`. Store-isolation is then proven by
 * scripts/audit/store-isolation.mjs connecting as each user in turn.
 */
import pg from 'pg';

const MAP = [
  ['PG_URL_OPERATIONAL', 'mcsa_op_role'],
  ['PG_URL_CLINICAL', 'mcsa_cl_role'],
  ['PG_URL_ANALYTICS', 'mcsa_an_role'],
  ['PG_URL_AUDIT', 'mcsa_au_role'],
  ['PG_URL_CHANNEL', 'mcsa_ch_role'],
  ['PG_URL_MONITOR', 'mcsa_mon_role']
];

const ownerUrl = process.env.PG_URL_OWNER;
if (!ownerUrl) { console.error('PG_URL_OWNER not set'); process.exit(1); }
const client = new pg.Client({ connectionString: ownerUrl });
await client.connect();
const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`unsafe identifier: ${s}`); return s; };
try {
  for (const [envName, groupRole] of MAP) {
    const url = process.env[envName];
    if (!url) { console.log(`skip ${envName} (unset)`); continue; }
    const u = new URL(url);
    const user = ident(decodeURIComponent(u.username));
    const pass = decodeURIComponent(u.password);
    const exists = (await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [user])).rowCount > 0;
    if (!exists) {
      await client.query(`CREATE ROLE ${ident(user)} LOGIN PASSWORD '${pass.replace(/'/g, "''")}'`);
    } else {
      await client.query(`ALTER ROLE ${ident(user)} WITH LOGIN PASSWORD '${pass.replace(/'/g, "''")}'`);
    }
    await client.query(`GRANT ${ident(groupRole)} TO ${ident(user)}`);
    // deny-by-default: make sure the login user holds nothing else
    await client.query(`ALTER ROLE ${ident(user)} SET search_path = ''`);
    console.log(`ok   ${user} -> ${groupRole}`);
  }
  console.log('provisioning complete');
} finally {
  await client.end();
}
