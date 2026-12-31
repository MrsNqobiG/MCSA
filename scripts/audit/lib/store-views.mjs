/**
 * L1009: what a login can read of another store THROUGH a view. A view reads with its owner's rights, so the right to
 * read the view is enough, and asking for the rights on the table behind it says "none". The path is followed through
 * views on views, in any schema, from the database's own record of what each view uses.
 */
const VIEWS = `
  WITH RECURSIVE uses AS (
    SELECT DISTINCT r.ev_class AS view, d.refobjid AS rel
    FROM pg_rewrite r JOIN pg_depend d ON d.classid = 'pg_rewrite'::regclass AND d.objid = r.oid AND d.refclassid = 'pg_class'::regclass
    WHERE d.refobjid <> r.ev_class
  ), path AS (
    SELECT view, rel FROM uses
    UNION SELECT p.view, u.rel FROM path p JOIN uses u ON u.view = p.rel
  )
  SELECT vn.nspname || '.' || v.relname AS view, v.oid::int8 AS oid, tn.nspname AS store, tn.nspname || '.' || t.relname AS reads
  FROM path p JOIN pg_class v ON v.oid = p.view JOIN pg_namespace vn ON vn.oid = v.relnamespace
  JOIN pg_class t ON t.oid = p.rel JOIN pg_namespace tn ON tn.oid = t.relnamespace
  WHERE v.relkind IN ('v', 'm') AND t.relkind IN ('r', 'p', 'f') AND tn.nspname = ANY($1) AND vn.nspname NOT IN ('pg_catalog', 'information_schema')
  ORDER BY 1, 4`;

/**
 * @param {import('pg').Client} owner @param {string[]} stores @param {{ user: string, schema: string }[]} logins each with its own store
 * @returns {Promise<{ user: string, view: string, reads: string }[]>} a right on one column counts, and so does one without the right to the schema
 */
export async function readsThroughViews(owner, stores, logins) {
  const found = [];
  for (const v of (await owner.query(VIEWS, [stores])).rows) {
    for (const { user, schema } of logins) {
      if (v.store === schema) continue;
      const { rows } = await owner.query(`SELECT has_any_column_privilege($1, $2::int8::oid, 'SELECT, INSERT, UPDATE') OR has_table_privilege($1, $2::int8::oid, 'DELETE') AS ok`, [user, v.oid]);
      if (rows[0].ok) found.push({ user, view: v.view, reads: v.reads });
    }
  }
  return found;
}
