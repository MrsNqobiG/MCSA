#!/usr/bin/env node
/**
 * db-grants — audit plan v3 U4, the database half (L69): role × table × privilege read from the
 * LIVE PostgreSQL catalogue, not from the migrations' intent. Read-only (catalogue queries as owner).
 *
 * For each of the six login roles (one per store, plus the metadata-only monitor login) it records the EFFECTIVE privileges — including
 * those inherited through role membership — on every table and view in the six store schemas, and
 * column-level grants where a role has no table-level SELECT. Then it flags, for a person to judge:
 *   - any privilege outside the role's own store (cross-store);
 *   - UPDATE / DELETE / TRUNCATE on the audit log by anyone;
 *   - TRUNCATE, REFERENCES or TRIGGER held by any app role (none should need them);
 *   - anything granted to PUBLIC in the store schemas;
 *   - SECURITY DEFINER functions (they run with their owner's rights) and who may execute them;
 *   - login roles with superuser / createrole / createdb / bypassrls;
 *   - CI-F1 (corrector A, 19 Dec 2026): any VIEW or materialised view in one store schema that reads a relation in
 *     another. A view runs with its OWNER's rights (unless security_invoker), so a role's own-schema SELECT on such a
 *     view reads the other store — has_table_privilege on the underlying table never shows it. Who can read the view
 *     is named in the flag, so an exact EXPECTED entry pins both the dependency and the readers.
 * Writes docs/audit/U4-db-grants.md. Exit 1 if a flag is not on the EXPECTED list below.
 */
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const OWNER = process.env.PG_URL_OWNER;
if (!OWNER) { console.error('db-grants SKIP: PG_URL_OWNER not set — this audit is NOT green, it did not run'); process.exit(2); }
const HOME = { operational: 'PG_URL_OPERATIONAL', clinical: 'PG_URL_CLINICAL', analytics: 'PG_URL_ANALYTICS', audit: 'PG_URL_AUDIT', channel: 'PG_URL_CHANNEL', monitor: 'PG_URL_MONITOR' };
const SCHEMAS = Object.keys(HOME);
const roles = Object.entries(HOME).map(([schema, env]) => ({ schema, user: process.env[env] ? decodeURIComponent(new URL(process.env[env]).username) : null })).filter((r) => r.user);
const PRIVS = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'];

const c = new pg.Client({ connectionString: OWNER });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows;

const rels = await q(`SELECT n.nspname AS s, c.relname AS t, c.relkind AS k FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                      WHERE n.nspname = ANY($1) AND c.relkind IN ('r','v','m','p') ORDER BY 1, 2`, [SCHEMAS]);
const flags = [];
const matrix = [];
for (const { schema: home, user } of roles) {
  for (const { s, t, k } of rels) {
    const fq = `"${s}"."${t}"`;
    const have = [];
    for (const p of PRIVS) if ((await q(`SELECT has_table_privilege($1, $2, $3) AS ok`, [user, fq, p]))[0].ok) have.push(p);
    let cols = [];
    if (!have.includes('SELECT')) cols = (await q(`SELECT attname FROM pg_attribute WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped
                                                   AND has_column_privilege($2, attrelid, attnum, 'SELECT') ORDER BY attnum`, [fq, user])).map((r) => r.attname);
    if (!have.length && !cols.length) continue;
    matrix.push({ user, home, rel: `${s}.${t}`, kind: k === 'v' ? 'view' : 'table', privs: have, cols });
    if (s !== home) flags.push(`cross-store: ${user} (${home}) has ${[...have, ...(cols.length ? [`SELECT(${cols.join(',')})`] : [])].join(', ')} on ${s}.${t}`);
    if (`${s}.${t}` === 'audit.log') for (const p of ['UPDATE', 'DELETE', 'TRUNCATE']) if (have.includes(p)) flags.push(`audit log: ${user} holds ${p} on audit.log`);
    for (const p of ['TRUNCATE', 'REFERENCES', 'TRIGGER']) if (have.includes(p)) flags.push(`unneeded privilege: ${user} holds ${p} on ${s}.${t}`);
  }
}
for (const r of await q(`SELECT table_schema AS s, table_name AS t, privilege_type AS p FROM information_schema.role_table_grants
                         WHERE grantee = 'PUBLIC' AND table_schema = ANY($1)`, [SCHEMAS])) flags.push(`PUBLIC holds ${r.p} on ${r.s}.${r.t}`);
const definers = await q(`SELECT n.nspname AS s, p.proname AS f, pg_get_userbyid(p.proowner) AS owner, p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                          WHERE p.prosecdef AND n.nspname = ANY($1) ORDER BY 1, 2`, [SCHEMAS]);
for (const d of definers) {
  const who = [];
  for (const { user } of roles) if ((await q(`SELECT has_function_privilege($1, $2::oid, 'EXECUTE') AS ok`, [user, d.oid]))[0].ok) who.push(user);
  const pub = (await q(`SELECT has_function_privilege('public', $1::oid, 'EXECUTE') AS ok`, [d.oid]))[0].ok;
  d.who = who; d.pub = pub;
  flags.push(`security definer: ${d.s}.${d.f}() runs as ${d.owner}; executable by ${pub ? 'PUBLIC (everyone)' : who.join(', ') || 'no app role'}`);
}
// CI-F1: cross-store views (dependency read from pg_rewrite/pg_depend, not from names)
const views = await q(`SELECT DISTINCT vn.nspname AS vs, v.relname AS vt, dn.nspname AS ds, d.relname AS dt,
                              COALESCE('security_invoker=true' = ANY(v.reloptions) OR 'security_invoker=on' = ANY(v.reloptions), false) AS invoker
                       FROM pg_rewrite r
                       JOIN pg_class v ON v.oid = r.ev_class JOIN pg_namespace vn ON vn.oid = v.relnamespace
                       JOIN pg_depend dep ON dep.objid = r.oid AND dep.classid = 'pg_rewrite'::regclass AND dep.refclassid = 'pg_class'::regclass
                       JOIN pg_class d ON d.oid = dep.refobjid JOIN pg_namespace dn ON dn.oid = d.relnamespace
                       WHERE v.relkind IN ('v','m') AND vn.nspname = ANY($1) AND dn.nspname <> vn.nspname
                         AND dn.nspname NOT IN ('pg_catalog','information_schema')
                       ORDER BY 1, 2, 3, 4`, [SCHEMAS]);
for (const v of views) {
  const readers = [];
  for (const { user } of roles) if ((await q(`SELECT has_table_privilege($1, $2, 'SELECT') AS ok`, [user, `"${v.vs}"."${v.vt}"`]))[0].ok) readers.push(user);
  flags.push(`cross-store view: ${v.vs}.${v.vt} reads ${v.ds}.${v.dt}${v.invoker ? ' (security_invoker)' : ' with its owner\'s rights'}; readable by ${readers.join(', ') || 'no app role'}`);
}
const attrs = await q(`SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls FROM pg_roles WHERE rolname = ANY($1)`, [roles.map((r) => r.user)]);
for (const a of attrs) for (const [k, n] of [['rolsuper', 'SUPERUSER'], ['rolcreaterole', 'CREATEROLE'], ['rolcreatedb', 'CREATEDB'], ['rolbypassrls', 'BYPASSRLS']]) if (a[k]) flags.push(`role attribute: ${a.rolname} has ${n}`);
await c.end();

/**
 * Flags a person has read against the migrations and judged INTENDED — each the EXACT flag text, with its
 * reason. Anything else fails. L69b (security review, 30 Sep): exact equality, never a pattern — the first
 * version used patterns (SELECT(.*), any definer function in a schema) that would have silently accepted the
 * monitor reading content or identity columns, a full-table audit-log read, or a new definer function open
 * to everyone. Adding or widening a grant now means editing this list, in review, with a reason.
 */
const MON = roles.find((r) => r.schema === 'monitor')?.user ?? '(no monitor login configured)';
const EXPECTED = [
  [`cross-store: ${MON} (monitor) has SELECT(status,created_at) on clinical.alert_outbox`, 'L101 (0027_alert_outbox.sql): the monitor counts undelivered Tier-1 alerts — status and age only, never the recipient or the ticket'],
  [`cross-store: ${MON} (monitor) has SELECT(created_at,severity_tier,status,claimed_at,timeout_at) on clinical.crisis_tickets`, 'Block M5 (0011_monitor.sql): ticket status and timing columns only — never content_enc, raised_by or claimed_by'],
  [`cross-store: ${MON} (monitor) has SELECT(ticket_id,at,kind) on clinical.ticket_events`, 'Block M5 (0011_monitor.sql): event kind and time for the fallback detector — never meta'],
  [`cross-store: ${MON} (monitor) has SELECT(is_backup,active) on operational.on_call`, 'Block M5: roster counts for roster_empty — never who is on call'],
  [`cross-store: ${MON} (monitor) has SELECT(at,event,props) on analytics.events`, 'Block M5 (0011_monitor.sql:42): the net-health detector counts service-worker beacons by device class (monitor-core.js:106); the only writer is the content-free beacon (api/telemetry/net), de-identified at capture'],
  [`cross-store view: monitor.audit_events reads audit.log with its owner's rights; readable by ${MON}`, 'Block M (0011_monitor.sql): hashed actor and reason only, for the monitor login ONLY — never meta or actor (store-isolation proves both are denied)'],
  [`security definer: monitor.audit_chain_broken_at() runs as ${decodeURIComponent(new URL(OWNER).username)}; executable by ${MON}`, 'Block M5 (0011_monitor.sql): gives the monitor the chain verdict (the first broken id) without reading audit rows; executable by the monitor login ONLY']
];
const judged = flags.map((f) => ({ f, why: EXPECTED.find(([exact]) => exact === f)?.[1] ?? null }));
const unexpected = judged.filter((j) => !j.why);

const byUser = roles.map(({ user, schema }) => {
  const rows = matrix.filter((m) => m.user === user);
  return `### \`${user}\` (store: ${schema}) — ${rows.length} relations\n\n| Relation | Kind | Privileges |\n|---|---|---|\n` +
    rows.map((m) => `| ${m.rel.startsWith(schema + '.') ? '' : '**'}\`${m.rel}\`${m.rel.startsWith(schema + '.') ? '' : '** (other store)'} | ${m.kind} | ${[m.privs.join(', '), m.cols.length ? `SELECT on columns: ${m.cols.join(', ')}` : ''].filter(Boolean).join('; ')} |`).join('\n');
}).join('\n\n');
const md = `# U4 — database role × privilege matrix (live catalogue)

*Generated by \`scripts/audit/db-grants.mjs\` (L69) on ${new Date().toISOString().slice(0, 10)} from the LOCAL database built by the migrations (the same migrations CI and production run). Effective privileges, including inherited ones, via \`has_table_privilege\` / \`has_column_privilege\`. It shows what the database allows — the application-level half of U4 (which route checks which role) is \`scripts/audit/staff-authz.mjs\` and \`tests/tier1/staff-authz.test.ts\`.*

## Flags (${flags.length}; ${unexpected.length} not on the expected list)

${judged.map((j) => `- ${j.why ? '' : '**UNEXPECTED** — '}${j.f}${j.why ? `  \n  *Expected:* ${j.why}` : ''}`).join('\n') || '- none'}

## Matrix

${byUser}
`;
fs.mkdirSync(path.join(ROOT, 'docs', 'audit'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'audit', 'U4-db-grants.md'), md);
console.log(`${unexpected.length ? 'FAIL' : 'PASS'} db-grants: ${matrix.length} role×relation rows, ${flags.length} flags, ${unexpected.length} unexpected — docs/audit/U4-db-grants.md`);
for (const u of unexpected) console.log('  UNEXPECTED ' + u.f);
process.exit(unexpected.length ? 1 : 0);
