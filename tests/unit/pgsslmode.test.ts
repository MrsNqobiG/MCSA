import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

/**
 * L930c: render.yaml sets PGSSLMODE=require so the owner connections (db-preflight, migrate, provision) are encrypted.
 * That only works if node-pg honours the variable for a URL with no sslmode, and if none of those tools sets its own
 * `ssl:` option (an explicit ssl: false would win over the variable).
 */
const probe = (env: Record<string, string>) => execFileSync(process.execPath, ['--input-type=module', '-e',
  "import pg from 'pg'; const c = new pg.Client({ connectionString: 'postgres://u:p@db.invalid:5432/x' }); process.stdout.write(JSON.stringify(c.connectionParameters.ssl ?? null));"],
  { env: { PATH: process.env.PATH ?? '', ...env } }).toString();

describe('PGSSLMODE=require reaches the owner connections (L930c)', () => {
  it('node-pg turns on TLS from PGSSLMODE when the URL has no sslmode', () => {
    expect(JSON.parse(probe({ PGSSLMODE: 'require' }))).toBe(true); // true = verify the server (not {rejectUnauthorized: false})
    expect(JSON.parse(probe({}))).toBeFalsy();
  });
  it('db-preflight, migrate and provision-db set no ssl option of their own, and their URLs carry no sslmode override', () => {
    for (const f of ['tools/db-preflight.mjs', 'tools/migrate.mjs', 'tools/provision-db.mjs']) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, f).toMatch(/new pg\.(Client|Pool)\(/);
      expect(s, f).not.toMatch(/new pg\.(Client|Pool)\(\{[^}]*\bssl\s*:/);
      expect(s, f).not.toMatch(/sslmode=(disable|allow|prefer|no-verify)/);
    }
  });
  it('nothing turns certificate checks off: src, tools, scripts, the Dockerfile and the deploy files', () => {
    const files: string[] = ['Dockerfile', 'render.yaml', 'fly.toml'];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = `${d}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/\.(m?js|ts|svelte)$/.test(e.name)) files.push(p);
      }
    };
    for (const d of ['src', 'tools', 'scripts']) walk(d);
    const off = /["']?rejectUnauthorized["']?\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|sslmode=(disable|allow|prefer|no-verify)|PGSSLMODE\s*[:=]\s*["']?(disable|allow|prefer|no-verify)/;
    const hits = files.filter((f) => fs.existsSync(f) && off.test(fs.readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
