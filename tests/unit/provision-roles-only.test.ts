import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** L942 (fourteenth review): the one thing `--roles-only` is for is a new server without the store roles. The test database always has them, so a stand-in server here has none, some or all. */
const ROLES = ['mcsa_op_role', 'mcsa_cl_role', 'mcsa_an_role', 'mcsa_au_role', 'mcsa_ch_role', 'mcsa_mon_role'];
describe('provision-db --roles-only on a server that lacks roles', () => {
  it('makes exactly the missing ones, none of which can sign in, and nothing else', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roles-only-')), stand = path.join(dir, 'pg.cjs');
    fs.writeFileSync(stand, `const C = require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype, there = process.env.THERE.split(','); C.connect = C.end = () => Promise.resolve(); C.query = (q, v) => { if (q.startsWith('SELECT')) return Promise.resolve({ rowCount: there.includes(v[0]) ? 1 : 0, rows: [] }); process.stdout.write('RAN ' + q + '\\n'); return Promise.resolve({ rowCount: 0, rows: [] }); };`);
    try {
      for (const there of [[], ROLES.slice(0, 2), ROLES]) {
        const r = spawnSync(process.execPath, ['--require', stand, 'tools/provision-db.mjs', '--roles-only'], { encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH, PG_URL_OWNER: 'postgres://u:p@localhost:1/x', THERE: there.join(',') } });
        expect([r.status, r.stderr], String(there)).toEqual([0, '']); expect(r.stdout.split('\n').filter((l) => l.startsWith('RAN ')), String(there)).toEqual(ROLES.filter((x) => !there.includes(x)).map((x) => `RAN CREATE ROLE ${x} NOLOGIN`)); expect(r.stdout).toContain('restore now');
      }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it('--server makes the missing ones too, and looks at a login through the server\'s own database, for the named one is not there yet', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roles-server-')), stand = path.join(dir, 'pg.cjs');
    fs.writeFileSync(stand, `const C = require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype, there = process.env.THERE.split(','); C.connect = function () { process.stdout.write('AT ' + this.user + ' ' + this.database + '\\n'); return Promise.resolve(); }; C.end = () => Promise.resolve(); C.query = (q, v) => { if (q.startsWith('SELECT')) return Promise.resolve({ rowCount: v && there.includes(v[0]) ? 1 : 0, rows: [] }); process.stdout.write('RAN ' + q + '\\n'); return Promise.resolve({ rowCount: 0, rows: [] }); };`);
    try {
      const r = spawnSync(process.execPath, ['--require', stand, 'tools/provision-db.mjs', '--server'], { encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH, PG_URL_OWNER: 'postgres://u:p@localhost:1/new_one', PG_URL_AUDIT: 'postgres://synth_login:p@localhost:1/new_one', THERE: [...ROLES.slice(1), 'synth_login'].join(',') } });
      expect([r.status, r.stderr]).toEqual([0, '']); const lines = r.stdout.split('\n'); expect(lines.filter((l) => l.startsWith('RAN CREATE'))).toEqual(['RAN CREATE ROLE mcsa_op_role NOLOGIN']);
      expect(lines.filter((l) => l.startsWith('AT '))).toEqual(['AT u postgres', 'AT synth_login postgres']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
});
