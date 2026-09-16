#!/usr/bin/env node
/**
 * migrate.mjs — tiny, transparent migration runner (kept dependency-free on purpose:
 * migrations here express CREATE ROLE / GRANT, which ORM-style runners fight).
 * Applies db/migrations/*.sql in name order, each in its own transaction, tracked in
 * public.schema_migrations. Connects as the owner (PG_URL_OWNER).
 */
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const dir = path.join(ROOT, 'db', 'migrations');
const url = process.env.PG_URL_OWNER;
if (!url) {
  console.error('PG_URL_OWNER not set — cannot migrate.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
    name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  const applied = new Set((await client.query('SELECT name FROM public.schema_migrations')).rows.map((r) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    if (applied.has(f)) { console.log(`skip ${f} (applied)`); continue; }
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO public.schema_migrations (name) VALUES ($1)', [f]);
      await client.query('COMMIT');
      console.log(`ok   ${f}`);
    } catch (e) {
      await client.query('ROLLBACK');
      console.error(`FAIL ${f}: ${e.message}`);
      process.exit(1);
    }
  }
  console.log('migrations complete');
} finally {
  await client.end();
}
