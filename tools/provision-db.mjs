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
 *   --server       do it through the server's own database (postgres), when the one named in the addresses is not there yet. Logins and
 *                  store roles belong to the server, so nothing more is needed; a store role that is missing is made
 */
import pg from 'pg';
import { address, letsIn, loginExists } from './db-logins.mjs';

const MAP = [
  ['PG_URL_OPERATIONAL', 'mcsa_op_role'],
  ['PG_URL_CLINICAL', 'mcsa_cl_role'],
  ['PG_URL_ANALYTICS', 'mcsa_an_role'],
  ['PG_URL_AUDIT', 'mcsa_au_role'],
  ['PG_URL_CHANNEL', 'mcsa_ch_role'],
  ['PG_URL_MONITOR', 'mcsa_mon_role']
];
const rolesOnly = process.argv.includes('--roles-only'), setPasswords = process.argv.includes('--set-passwords'), onServer = process.argv.includes('--server');
const stop = (why) => { console.error(why); process.exit(1); };

const ownerUrl = process.env.PG_URL_OWNER;
if (!ownerUrl) stop('PG_URL_OWNER not set');
const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`unsafe identifier: ${s}`); return s; };
const read = (name) => { try { return address(name, process.env[name]); } catch (e) { return stop(e.message); } };
const owner = read('PG_URL_OWNER');

const logins = rolesOnly ? [] : MAP.filter(([name]) => { if (!process.env[name]) console.log(`skip ${name} (unset)`); return process.env[name]; }).map(([name, role]) => { const a = read(name); return { name, role, ...a, user: ident(a.user) }; });
// one login under two names would hold two store roles, and nothing would show it
const all = [...logins, { name: 'PG_URL_OWNER', user: owner.user }], same = all.filter((a) => all.some((b) => b !== a && b.user === a.user));
if (!rolesOnly && same.length) stop(`${same.map((a) => a.name).join(', ')}: the same database login. Each store needs one of its own, and none may be the owner's. Nothing was changed.`);

const at = new URL(owner.url);
if (onServer) at.pathname = '/postgres';
const client = new pg.Client({ connectionString: onServer ? at.toString() : ownerUrl });
await client.connect();
try {
  for (const [, role] of MAP) if (rolesOnly || onServer) {
    const there = await loginExists(client, role);
    if (!there) await client.query(`CREATE ROLE ${ident(role)} NOLOGIN`);
    console.log(`${there ? 'there' : 'ok  '} ${role}`);
  }
  for (const l of logins) {
    l.exists = await loginExists(client, l.user);
    const probe = new URL(l.url); if (onServer) probe.pathname = '/postgres'; // the one in the address is not there yet
    l.answer = l.exists && !setPasswords ? await letsIn(probe.toString()) : '';
    l.keep = l.answer === 'yes';
  }
  const other = logins.filter((l) => l.answer === 'other password').map((l) => l.name), unknown = logins.filter((l) => !['', 'yes', 'other password'].includes(l.answer));
  // a login that an earlier mistake gave a second store loses it: before any password is changed, and looked at again after, because PostgreSQL only warns when it takes nothing away
  const second = async () => (await client.query('SELECT u.rolname AS login, g.rolname AS role, b.rolname AS by FROM pg_auth_members m JOIN pg_roles g ON g.oid = m.roleid JOIN pg_roles u ON u.oid = m.member JOIN pg_roles b ON b.oid = m.grantor WHERE g.rolname = ANY($1) AND u.rolname = ANY($2)', [MAP.map((x) => x[1]), logins.map((l) => l.user)])).rows.filter((m) => logins.some((l) => l.user === m.login && l.role !== m.role));
  const was = rolesOnly || other.length || unknown.length ? [] : await second();
  for (const m of was) await client.query(`REVOKE ${ident(m.role)} FROM ${m.login} GRANTED BY ${client.escapeIdentifier(m.by)}`).catch(() => {});
  const still = was.length ? await second() : [], held = (m) => still.some((x) => x.login === m.login && x.role === m.role && x.by === m.by);
  for (const m of was) if (!held(m)) console.log(`took ${m.role} from ${m.login}`);
  if (unknown.length) { console.error(`${unknown.map((l) => `${l.name} (${l.answer})`).join(', ')}: could not check whether this login takes its password. That says nothing about the password itself. Nothing was changed. Look at the server first, then run this again.`); process.exitCode = 1; }
  else if (other.length) { console.error(`${other.join(', ')}: this login exists on the server with another password. It is one login for every database there, so a new password would lock out whatever uses it now, the live app included. Nothing was changed. If you mean it: --set-passwords.`); process.exitCode = 1; }
  else if (still.length) { console.error(`${still.map((m) => `${m.login} still holds ${m.role}, given by ${m.by}`).join('; ')}: this login can read a store that is not its own, and the owner may not take that away. No password was changed. Take it away as the one who gave it, or as the server's administrator, then run this again.`); process.exitCode = 1; }
  else {
    for (const { user, pass, role, exists, keep } of logins) {
      if (!keep) await client.query(`${exists ? 'ALTER' : 'CREATE'} ROLE ${user} WITH LOGIN PASSWORD '${pass.replace(/'/g, "''")}'`);
      await client.query(`GRANT ${ident(role)} TO ${user}`);
      await client.query(`ALTER ROLE ${user} SET search_path = ''`);
      console.log(`ok   ${user} -> ${role}`);
    }
    console.log(rolesOnly ? 'the store roles are there: restore now' : 'provisioning complete');
  }
} finally {
  await client.end();
}
