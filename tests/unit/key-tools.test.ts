import { describe, it, expect, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** L942: what the two tools say and do when something fails, run as the host runs them, with a stand-in for the bundled code. */
/** when Stryker plants a bug in the tool, the process that runs the tool must know which one */
const PLANTED = () => { const m = process.env.__STRYKER_ACTIVE_MUTANT__; return m === undefined ? {} : { __STRYKER_ACTIVE_MUTANT__: m }; };
const made: string[] = [];
afterEach(() => { for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });
const image = (tool: string, files: Record<string, string>) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'key-tools-')); made.push(d);
  for (const [f, text] of Object.entries({ 'package.json': '{"type":"module"}', [tool]: fs.readFileSync(tool, 'utf8'), ...files })) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), text); }
  return (args: string[] = []) => { const r = spawnSync(process.execPath, [tool, ...args], { cwd: d, encoding: 'utf8', env: { PATH: process.env.PATH, ...PLANTED(), ...Object.fromEntries(['CLINICAL', 'OPERATIONAL', 'AUDIT', 'MONITOR'].map((s) => [`PG_URL_${s}`, 'postgres://u:synthetic-pass@db/x'])) } }); return { code: r.status, out: r.stdout + r.stderr, ran: fs.existsSync(path.join(d, 'ran')) ? fs.readFileSync(path.join(d, 'ran'), 'utf8') : '' }; };
};

describe('tools/rekey-fields.mjs: how it ends', () => {
  const zero = '{ current: 3, stale: 0, resealed: 2, kept: 0, changedMeanwhile: 0, unreadable: 0, damaged: 0 }';
  const run = (body: string) => image('tools/rekey-fields.mjs', { 'build/tools/field-reseal.mjs': `const counts = { 'auth.totp_secret': ${zero} }; export const readsOldFormat = () => true; export const verdict = () => ({ code: 0, line: 'VERDICT' }); export async function resealAll(o) { ${body} }` })(['--by', 'test', '--reason', 'synthetic', '--apply']);
  it.each([
    ['finished, but its last line is not on record', `throw Object.assign(new Error('SECRET'), { code: '57P01', counts, finished: true });`, ['the run finished (values were re-sealed): VERDICT', 'write down this run and its counts yourself'], ['stopped part way', 'no field value was read']],
    ['stopped part way', `throw Object.assign(new Error('SECRET'), { code: '57P01', counts });`, ['stopped part way: what was re-sealed stays so', 'failed (57P01)'], ['the run finished', 'no field value was read']],
    ['another run is going', `throw Object.assign(new Error('SECRET'), { code: 'ALREADY_RUNNING' });`, ['another run is going; nothing was read'], ['part way', 'no field value was read or changed']],
    ['no alert could be raised', `throw Object.assign(new Error('SECRET'), { code: 'NO_MONITOR' });`, ['this run would raise no alert; nothing was read'], ['part way', 'no field value was read or changed']],
    ['a security lockdown is on', `throw Object.assign(new Error('SECRET'), { code: 'LOCKDOWN' });`, ['a security lockdown is on', 'two admins must end it', 'no field value was read or changed'], ['part way']],
    ['the old form is still written', `throw Object.assign(new Error('SECRET'), { code: 'OLD_FORMAT_WRITER' });`, ['FIELD_WRITE_FORMAT is not mcs2'], ['part way']],
    ['the settings are refused', `throw new Error('REFUSING TO START: X');`, ['REFUSING TO START: X', 'no field value was read or changed'], ['part way']]
  ])('%s', (_name, body, says, never) => {
    const r = run(body);
    expect(r.code).toBe(1);
    for (const s of says) expect(r.out).toContain(s);
    for (const s of [...never, 'SECRET', 'synthetic-pass']) expect(r.out).not.toContain(s);
  });
  it('every value that did not open is listed, because a person must record each one, and the last line decides the exit', () => {
    const r = run(`for (let i = 0; i < 60; i++) o.onUnreadable('auth.totp_secret', 'sha' + i); return counts;`);
    expect([r.code, r.out.trim().split('\n').at(-1)]).toEqual([0, 'VERDICT']);
    expect([r.out.includes('auth.totp_secret sha0'), r.out.includes('sha59')]).toEqual([true, true]);
    expect(run('return counts;').out).not.toContain('did not open');
  });
});

describe('tools/release.mjs: the settings first, then the migrations, then the roles', () => {
  const step = (name: string, code = 0) => `import fs from 'node:fs'; fs.appendFileSync('ran', '${name} '); process.exit(${code});`;
  const RIGHT = { missing: [], wrong: [], oldFormat: false, unchecked: 0, badEntries: 0, noKey: false };
  const run = (settings: string | null, migrate = 0, keys: string | null = `return ${JSON.stringify(RIGHT)};`) => image('tools/release.mjs', { ...(settings === null ? {} : { 'build/tools/settings.mjs': `export function releaseEnv() { ${settings} }` }), ...(keys === null ? {} : { 'build/tools/field-reseal.mjs': `setInterval(() => {}, 1000); export async function keyProblems() { ${keys} }` }), 'tools/migrate.mjs': step('migrate', migrate), 'tools/provision-db.mjs': step('provision') })();
  it('right settings: both steps, in order', () => expect(run('')).toEqual({ code: 0, out: '', ran: 'migrate provision ' }));
  it('wrong settings: nothing runs, and it says which setting', () => expect(run(`throw new Error('REFUSING TO START: FIELD_KEYS: x');`)).toEqual({ code: 1, out: 'REFUSING TO START: FIELD_KEYS: x\n', ran: '' }));
  it('settings that could not be checked: nothing runs, and no message that could quote one', () => {
    const r = run(`throw new Error('SECRET');`); expect([r.code, r.ran, r.out.includes('SECRET')]).toEqual([1, '', false]);
    expect(run(null)).toMatchObject({ code: 1, ran: '' });
  });
  it('a migration fails: its exit code, and the roles are not touched', () => expect(run('', 3)).toMatchObject({ code: 3, ran: 'migrate ' }));
  it.each([[{ missing: [77] }, 'need 1 key(s) that are not in FIELD_KEYS'], [{ wrong: [78, 79] }, '2 key(s) do not open the staff values'], [{ oldFormat: true }, 'older values are stored'], [{ noKey: true }, 'no field key']])('keys that do not open what is stored stop it, and no key id is printed: %j', (fault, says) => {
    const r = run('', 0, `return ${JSON.stringify({ ...RIGHT, ...fault })};`);
    expect([r.code, r.ran, r.out.includes(says), /7[789]/.test(r.out)]).toEqual([1, 'migrate provision ', true, false]);
  });
  it('could not be asked: said, never called right, and not a reason to stop', () => {
    for (const keys of [`throw new Error('SECRET');`, `return ${JSON.stringify({ ...RIGHT, unchecked: 2 })};`, null]) { const r = run('', 0, keys); expect([r.code, r.out.includes('NOT CHECKED'), r.out.includes('SECRET')]).toEqual([0, true, false]); }
  });
  it('the build makes the bundle after the app, so the release has it', () => {
    const build = JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts.build as string;
    expect(build.indexOf('tools/build-rekey.mjs')).toBeGreaterThan(build.indexOf('vite build'));
  });
});
