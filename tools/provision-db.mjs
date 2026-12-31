#!/usr/bin/env node
/**
 * provision-db.mjs — create the per-store LOGIN users and grant each exactly one
 * group role. Credentials come from the PG_URL_* env vars (never hardcoded).
 * Run as owner after `npm run migrate`. Store-isolation is then proven by
 * scripts/audit/store-isolation.mjs connecting as each user in turn.
 *
 * A login belongs to the whole PostgreSQL server, not to one database: a new password here is a new password for every
 * database on that server. So a login that exists and does not take the given password stops this, before anything is
 * changed, unless --set-passwords says that it is meant (tools/release.mjs says so: its settings are the live ones).
 *
 *   --roles-only   only the group roles that hold the store walls, for an empty server BEFORE a backup is restored into it
 *                  (a backup of one database names them and does not hold them: docs/runbooks/field-key-rotation.md)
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
const rolesOnly = process.argv.includes('--roles-only'), setPasswords = process.argv.includes('--set-passwords');
const stop = (why) => { console.error(why); process.exit(1); };

const ownerUrl = process.env.PG_URL_OWNER;
if (!ownerUrl) stop('PG_URL_OWNER not set');
const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`unsafe identifier: ${s}`); return s; };
/** does this address let its login in, with the password it names? */
const letsIn = async (url) => { const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 }); c.on('error', () => {}); try { await c.connect(); return true; } catch { return false; } finally { await c.end().catch(() => {}); } };

const logins = rolesOnly ? [] : MAP.filter(([name]) => { if (!process.env[name]) console.log(`skip ${name} (unset)`); return process.env[name]; }).map(([name, role]) => { const url = process.env[name], u = new URL(url); return { name, role, url, user: ident(decodeURIComponent(u.username)), pass: decodeURIComponent(u.password) }; });
// one login under two names would hold two store roles, and nothing would show it
const all = [...logins, { name: 'PG_URL_OWNER', user: decodeURIComponent(new URL(ownerUrl).username) }], same = all.filter((a) => all.some((b) => b !== a && b.user === a.user));
if (!rolesOnly && same.length) stop(`${same.map((a) => a.name).join(', ')}: the same database login. Each store needs one of its own, and none may be the owner's. Nothing was changed.`);

const client = new pg.Client({ connectionString: ownerUrl });
await client.connect();
try {
  for (const [, role] of MAP) if (rolesOnly) {
    const there = (await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [role])).rowCount > 0;
    if (!there) await client.query(`CREATE ROLE ${ident(role)} NOLOGIN`);
    console.log(`${there ? 'there' : 'ok  '} ${role}`);
  }
  for (const l of logins) {
    l.exists = (await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [l.user])).rowCount > 0;
    l.keep = l.exists && !setPasswords && (await letsIn(l.url));
  }
  const other = logins.filter((l) => l.exists && !l.keep && !setPasswords);
  if (other.length) { console.error(`${other.map((l) => l.name).join(', ')}: this login exists on the server with another password. It is one login for every database there, so a new password would lock out whatever uses it now, the live app included. Nothing was changed. If you mean it: --set-passwords.`); process.exitCode = 1; }
  else {
    for (const { user, pass, role, exists, keep } of logins) {
      if (!keep) await client.query(`${exists ? 'ALTER' : 'CREATE'} ROLE ${user} WITH LOGIN PASSWORD '${pass.replace(/'/g, "''")}'`);
      await client.query(`GRANT ${ident(role)} TO ${user}`);
      // deny-by-default: the login holds no other store's role, also not one from an earlier mistake
      const more = (await client.query('SELECT g.rolname FROM pg_auth_members m JOIN pg_roles g ON g.oid = m.roleid JOIN pg_roles u ON u.oid = m.member WHERE u.rolname = $1 AND g.rolname = ANY($2) AND g.rolname <> $3', [user, MAP.map((x) => x[1]), role])).rows;
      for (const { rolname } of more) { await client.query(`REVOKE ${ident(rolname)} FROM ${user}`); console.log(`took ${rolname} from ${user}`); }
      await client.query(`ALTER ROLE ${user} SET search_path = ''`);
      console.log(`ok   ${user} -> ${role}`);
    }
    console.log(rolesOnly ? 'the store roles are there: restore now' : 'provisioning complete');
  }
} finally {
  await client.end();
}
