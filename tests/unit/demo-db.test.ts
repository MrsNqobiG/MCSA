import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { generate } from 'otplib';
import { ciphertextAt, addWriteFormat, withWriteFormat, assertDemoName, cleanEnv, demoEnvText, parseEnv, seedLogPath } from '../../tools/demo-db.mjs';
import { staleBuild } from '../../tools/demo-start.mjs';

/**
 * L144 — the demo set-up (found by the demo-readiness check, 8 Nov: as written, the runbook could not start). These
 * pin the settings whose absence would break the day. Nothing here connects to a database.
 */
describe('the demo database name', () => {
  for (const bad of ['mcsa', 'mcsa_test', 'mcsa_v2_test', 'postgres', 'production', 'mcsa_demo; DROP DATABASE mcsa', 'MCSA_DEMO', 'demo-db']) {
    it(`refuses ${bad}`, () => { expect(() => assertDemoName(bad)).toThrow(/REFUSED/); });
  }
  it('accepts mcsa_demo', () => { expect(assertDemoName('mcsa_demo')).toBe('mcsa_demo'); });
});

describe('the generated demo environment', () => {
  const vars = parseEnv(demoEnvText('mcsa_demo'));

  it('sets ORIGIN to the address the phone opens, or every form is refused as cross-site', () => {
    expect(vars.ORIGIN).toBe('http://localhost:3000');
    expect(vars.PORT).toBe('3000');
  });
  it('listens on this laptop only, not on the venue network', () => { expect(vars.HOST).toBe('127.0.0.1'); });
  it('every store points at the demo database, none at a test or default one', () => {
    const urls = Object.entries(vars).filter(([k]) => k.startsWith('PG_URL_'));
    expect(urls.map(([k]) => k).sort()).toEqual(['PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_CLINICAL', 'PG_URL_MONITOR', 'PG_URL_OPERATIONAL', 'PG_URL_OWNER']);
    for (const [, u] of urls) expect(new URL(u).pathname).toBe('/mcsa_demo');
  });
  it('has its own audit queue file, so a test run cannot replay events into it', () => {
    expect(vars.AUDIT_QUEUE_PATH).toBe('data/audit-queue-mcsa_demo.jsonl');
  });
  it('runs on unsigned clinical rules openly, in demo mode', () => { expect(vars.CLINICAL_RULES_MODE).toBe('demo'); });
  it('sets no alert sender: the words said aloud are that no phone is alerted', () => { expect(vars.ALERT_SENDER).toBeUndefined(); });
  it('sets no test-only limit, which a production start would refuse', () => { expect(vars.RATE_LIMIT_MULTIPLIER).toBeUndefined(); });
  it('generates fresh secrets of the right shape each time', () => {
    const other = parseEnv(demoEnvText('mcsa_demo'));
    expect(vars.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(vars.CLINICAL_FIELD_KEY).toMatch(/^[0-9a-f]{64}$/);
    expect(vars.SEED_MFA_SECRET).toMatch(/^[A-Z2-7]{32}$/);
    expect(other.SESSION_SECRET).not.toBe(vars.SESSION_SECRET);
    expect(other.CLINICAL_FIELD_KEY).not.toBe(vars.CLINICAL_FIELD_KEY);
    expect(other.SEED_MFA_SECRET).not.toBe(vars.SEED_MFA_SECRET);
  });
});

describe('the authenticator key for demo staff', () => {
  it('is one a real authenticator library accepts: a badly sized key would stop every staff sign-in on stage', async () => {
    for (let i = 0; i < 20; i++) {
      const { SEED_MFA_SECRET } = parseEnv(demoEnvText('mcsa_demo'));
      expect(await generate({ secret: SEED_MFA_SECRET })).toMatch(/^[0-9]{6}$/);
    }
  });
});

describe('a shell that has sourced the test helpers cannot redirect the demo', () => {
  it('clears test URLs and test-only settings, so the demo file alone decides', () => {
    const shell = { PATH: 'x', PG_URL_OWNER: 'postgres://t/mcsa_test', PG_URL_CLINICAL: 'postgres://t/mcsa_test', RATE_LIMIT_MULTIPLIER: '10', FIELD_KEYS: '1:x', FIELD_ACTIVE_KEY_ID: '2', FIELD_WRITE_FORMAT: 'v1', ALLOW_LEGACY_FIELD_FORMAT: 'false', ALERT_SENDER: 'fake', AI_PROVIDER: 'fake', CI: 'true', NODE_ENV: 'production', DB: 'mcsa_test', SESSION_SECRET: 'test' };
    const env = cleanEnv({ SESSION_SECRET: 'demo', PG_URL_OWNER: 'postgres://d/mcsa_demo' }, shell);
    expect(env).toEqual({ PATH: 'x' });
  });
});

describe('the seed log', () => {
  it('is a .log file in scripts/dev, which git ignores', () => {
    expect(seedLogPath('mcsa_demo').replace(/\\/g, '/')).toBe('scripts/dev/mcsa_demo-seed.log');
  });
});

describe('L942: the new field format in the demo', () => {
  it('a demo file from before it gets it at a reset; one that has it is not touched', () => {
    const on = 'A=1\nFIELD_WRITE_FORMAT=mcs2\n';
    for (const was of ['A=1\n', 'A=1', 'A=1\nFIELD_WRITE_FORMAT=\n', 'A=1\r\nFIELD_WRITE_FORMAT= \r\n']) expect(withWriteFormat(was).replace(/\r/g, ''), JSON.stringify(was)).toBe(on);
    expect(withWriteFormat('A=1\nFIELD_WRITE_FORMAT='), 'no line end after it').toBe(on);
    expect(withWriteFormat('# old: FIELD_WRITE_FORMAT=v1\nB=2\n'), 'only a line that sets it counts, and no other line is touched').toBe('# old: FIELD_WRITE_FORMAT=v1\nB=2\nFIELD_WRITE_FORMAT=mcs2\n');
    const made = demoEnvText('mcsa_demo');
    expect([parseEnv(made).FIELD_WRITE_FORMAT, withWriteFormat(made) === made, /[^\n]\n$/.test(made)], 'a new file has it from the start').toEqual(['mcs2', true, true]);
    const owner = new URL(parseEnv(made).PG_URL_OWNER);
    expect([owner.username, owner.password !== ''], 'a login and its own password').toEqual(['mcsa_owner', true]);
    for (const was of [on, 'FIELD_WRITE_FORMAT=v1\nB=2\n']) expect(withWriteFormat(was)).toBe(was);
  });
  it('the on-stage proof shows ciphertext in the new form and the old one, and never takes a plain word for it', () => {
    expect([Buffer.concat([Buffer.from('MCS2'), randomBytes(45)]), randomBytes(44), Buffer.from('MCS2'), Buffer.from('heavy'.padEnd(16, '\0')), 'heavy', null].map(ciphertextAt)).toEqual([33, 28, 0, 0, 0, 0]);
    expect([Buffer.concat([Buffer.from('MCS2'), randomBytes(29)]), Buffer.concat([Buffer.from('MCS2'), randomBytes(30)]), Buffer.alloc(28, 1), Buffer.alloc(29, 1)].map(ciphertextAt), 'a header with nothing after it holds no ciphertext').toEqual([0, 33, 0, 28]);
  });
});

describe('L942: a build from before the demo database', () => {
  it('can not read what was seeded, so the demo and its link do not start; an older database with its own older build does', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-build-')), now = { FIELD_WRITE_FORMAT: 'mcs2' };
    try {
      fs.mkdirSync(path.join(dir, 'build/tools'), { recursive: true }); fs.writeFileSync(path.join(dir, 'build/index.js'), '');
      expect(staleBuild(dir, now)).toContain('Run: npm run build'); expect(staleBuild(dir, {})).toBe('');
      fs.writeFileSync(path.join(dir, 'build/tools/field-reseal.mjs'), ''); expect(staleBuild(dir, now)).toBe('');
      // the two tools themselves, before they touch a database, a port or a tunnel; the link is given its folder, and looks there
      fs.rmSync(path.join(dir, 'build/tools/field-reseal.mjs')); fs.writeFileSync(path.join(dir, '.env.demo'), 'FIELD_WRITE_FORMAT=mcs2\nORIGIN=http://localhost:1\n');
      const tool = (f: string) => path.resolve('tools', f), says = (cwd: string, ...args: string[]) => { const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH } }); return [r.status, r.stderr.trim()]; };
      const OLD = [1, expect.stringContaining('This build is older than the demo database')], away = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-away-'));
      try { expect(says(dir, tool('demo-start.mjs'))).toEqual(OLD); expect(says(away, tool('demo-link.mjs'), '--env', '.env.demo', '--port', '1', '--gate', '2', '--name', 'x', '--dir', dir)).toEqual(OLD); expect(fs.readdirSync(away), 'nothing was made').toEqual([]); }
      finally { fs.rmSync(away, { recursive: true, force: true }); }
      // a reset that is refused, or can't make the database, leaves the file as it was: a demo that still runs on it keeps the form its build reads
      const old = path.join(dir, 'other.env'), down = path.join(dir, 'down.cjs');
      // no database in this test: a real one of that name would be dropped
      fs.writeFileSync(down, `require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype.connect = () => Promise.reject(new Error('SYNTH no database'));`);
      const reset = () => spawnSync(process.execPath, ['--require', down, tool('demo-db.mjs'), '--env', 'other.env', '--db', 'mcsa_demo_unit_nobody', '--reset'], { cwd: dir, encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH } });
      for (const [points, says] of [['mcsa_test', 'REFUSED: other.env points at another database'], ['mcsa_demo_unit_nobody', 'SYNTH no database']]) {
        const text = `A=1\nPG_URL_OWNER=postgres://u:p@localhost:1/${points}\n`; fs.writeFileSync(old, text);
        const r = reset(); expect([r.status, r.stderr], points).toEqual([1, expect.stringContaining(says)]); expect(r.stdout, points).not.toContain('added FIELD_WRITE_FORMAT'); expect(fs.readFileSync(old, 'utf8'), points).toBe(text);
      }
      // the database is made anew (stood in for): only then does the file get the setting, and only one that lacks it; it stops at the next step, which this folder does not have
      fs.writeFileSync(down, `const C = require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype; C.query = C.end = () => Promise.resolve(); C.connect = () => { process.stdout.write('SYNTH stand-in\\n'); return Promise.resolve(); };`);
      for (const [has, text] of [[false, 'A=1\nPG_URL_OWNER=postgres://u:p@localhost:1/mcsa_demo_unit_nobody\n'], [true, 'FIELD_WRITE_FORMAT=mcs2\nPG_URL_OWNER=postgres://u:p@localhost:1/mcsa_demo_unit_nobody\n']] as const) {
        fs.writeFileSync(old, text); const r = reset(); expect(r.stderr).toContain('tools/migrate.mjs failed'); expect(r.stdout, 'never a real database').toContain('SYNTH stand-in'); expect(r.stdout.includes('added FIELD_WRITE_FORMAT=mcs2 to other.env: run npm run build')).toBe(!has); expect(fs.readFileSync(old, 'utf8')).toBe(has ? text : text + 'FIELD_WRITE_FORMAT=mcs2\n');
      }
      // a store login that is on the server and does not get in: refused before the old demo is dropped
      fs.writeFileSync(down, `const C = require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype; C.end = () => Promise.resolve(); C.connect = function () { return this.user === 'mcsa_op' ? Promise.reject(Object.assign(new Error('x'), { code: '28P01' })) : Promise.resolve(); }; C.query = (q) => { if (!q.includes('pg_roles')) process.stdout.write('RAN ' + q + '\\n'); return Promise.resolve({ rowCount: 1 }); };`);
      fs.writeFileSync(old, 'A=1\nPG_URL_OWNER=postgres://u:p@localhost:1/mcsa_demo_unit_nobody\nPG_URL_CLINICAL=postgres://mcsa_cl:SECRET@localhost:1/mcsa_demo_unit_nobody\nPG_URL_OPERATIONAL=postgres://mcsa_op:SECRET@localhost:1/mcsa_demo_unit_nobody\n');
      const no = reset(); expect([no.status, no.stdout.includes('RAN')]).toEqual([1, false]); expect(no.stderr).toContain('REFUSED: PG_URL_OPERATIONAL (other password)'); expect(no.stderr).toContain('node --env-file=other.env tools/provision-db.mjs --server --set-passwords'); expect(no.stderr).not.toContain('SECRET');
      // the same look at a server where that login is not there yet, where the demo database is not there yet, and where nobody can tell
      const stand = (login: string, there: number) => `const C = require(${JSON.stringify(path.resolve('node_modules/pg'))}).Client.prototype; C.end = () => Promise.resolve(); C.connect = function () { return this.user === 'mcsa_op' && ${login} ? Promise.reject(Object.assign(new Error('x'), { code: '${there ? '53300' : '28P01'}' })) : Promise.resolve(); }; C.query = (q) => { if (!q.includes('pg_roles')) process.stdout.write('RAN ' + q + '\\n'); return Promise.resolve({ rowCount: ${there} }); };`;
      for (const s of [stand('true', 0), stand("this.database !== 'postgres'", 1)]) { fs.writeFileSync(down, s); const r = reset(); expect(r.stdout, r.stderr).toContain('RAN DROP DATABASE IF EXISTS mcsa_demo_unit_nobody'); }
      fs.writeFileSync(down, stand('true', 1)); const full = reset(); expect([full.status, full.stdout.includes('RAN')]).toEqual([1, false]); expect(full.stderr).toContain('PG_URL_OPERATIONAL (53300): could not check'); expect(full.stderr).not.toMatch(/set-passwords|SECRET/);
      // no demo file yet: one is written, for this database
      fs.rmSync(old); expect(reset().stdout).toContain('wrote other.env'); expect(fs.readFileSync(old, 'utf8')).toMatch(/^PG_URL_OWNER=\S+\/mcsa_demo_unit_nobody$/m);
      // a reset adds the setting to a file from before it, once
      fs.writeFileSync(path.join(dir, 'old.env'), 'A=1\n'); expect([addWriteFormat(path.join(dir, 'old.env')), addWriteFormat(path.join(dir, 'old.env')), fs.readFileSync(path.join(dir, 'old.env'), 'utf8')]).toEqual([true, false, 'A=1\nFIELD_WRITE_FORMAT=mcs2\n']);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    const page = fs.readFileSync('docs/runbooks/demo-usb-rehearsal.md', 'utf8'), day = page.split('## On the day')[1]; expect(day.indexOf('npm run build')).toBeLessThan(day.indexOf('demo-db.mjs --reset'));
    for (const said of ['Stop the server first', 'Only if the code changed since the last build', 'If the build fails, stop: do not reset']) expect(day.slice(0, day.indexOf('demo-db.mjs --reset')), said).toContain(said);
    expect(page).toContain('if that fails, do not reset'); expect(page.split('## Between the rehearsal and the show')[1]).toMatch(/^\s*Stop the server/);
  });
});
