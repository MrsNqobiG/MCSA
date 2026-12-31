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
  return (args: string[] = [], env: Record<string, string> = {}) => { const r = spawnSync(process.execPath, [tool, ...args], { cwd: d, encoding: 'utf8', env: { PATH: process.env.PATH, ...PLANTED(), ...env, ...Object.fromEntries(['CLINICAL', 'OPERATIONAL', 'AUDIT', 'MONITOR'].map((s) => [`PG_URL_${s}`, 'postgres://u:synthetic-pass@db/x'])) } }); return { code: r.status, out: r.stdout + r.stderr, ran: fs.existsSync(path.join(d, 'ran')) ? fs.readFileSync(path.join(d, 'ran'), 'utf8') : '' }; };
};

describe('tools/rekey-fields.mjs: how it ends', () => {
  const zero = '{ current: 3, stale: 0, resealed: 2, kept: 0, changedMeanwhile: 0, unreadable: 0, damaged: 0 }';
  const run = (body: string, bad = 0) => image('tools/rekey-fields.mjs', { 'build/tools/field-reseal.mjs': `const counts = { 'auth.totp_secret': ${zero} }; export const readsOldFormat = () => true; export const badEntries = () => ${bad}; export const verdict = () => ({ code: 0, line: 'VERDICT' }); export async function resealAll(o) { ${body} }` })(['--by', 'test', '--reason', 'synthetic', '--apply']);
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
    expect(run('return counts;').out).not.toMatch(/did not open|left out/);
    expect(run('return counts;', 1).out, 'a mistyped entry is said where the person sees the value still counted').toContain('1 wrong entry or entries in config/field-values-lost.v0.json were left out');
  });
});

describe('tools/release.mjs: the settings first, then the migrations, then the keys, and last the database passwords', () => {
  const step = (name: string, code = 0) => `import fs from 'node:fs'; fs.appendFileSync('ran', '${name}' + (process.argv[2] ? '[' + process.argv[2] + ']' : '') + ' '); process.exit(${code});`;
  const RIGHT = { missing: [], wrong: [], oldFormat: false, unchecked: 0, badEntries: 0, noKey: false };
  const run = (settings: string | null, migrate: number | string = 0, keys: string | null = `return ${JSON.stringify(RIGHT)};`, env = {}, over: Record<string, string> = {}) => image('tools/release.mjs', { 'tools/key-check.mjs': fs.readFileSync('tools/key-check.mjs', 'utf8'), ...(settings === null ? {} : { 'build/tools/settings.mjs': `export function releaseEnv() { ${settings}; return { FIELD_WRITE_FORMAT: 'mcs2' }; }` }), ...(keys === null ? {} : { 'build/tools/field-reseal.mjs': `setInterval(() => {}, 1000); export async function keyProblems() { ${keys} }` }), 'tools/migrate.mjs': typeof migrate === 'string' ? migrate : `console.log('MIGRATED');` + step('migrate', migrate), 'tools/provision-db.mjs': step('provision'), ...over })([], env);
  it('new values would be written in the old form: said, and it is not a fault', () => {
    for (const settings of ['return {}', "return { FIELD_WRITE_FORMAT: 'v1' }", 'return undefined']) { const r = run(settings); expect([r.code, r.ran, r.out], settings).toEqual([0, 'migrate provision[--set-passwords] ', expect.stringMatching(/^release: FIELD_WRITE_FORMAT is not mcs2, [^\n]+Step 0 in docs\/runbooks\/field-key-rotation\.md\.\nMIGRATED\n$/)]); }
    expect(fs.readFileSync('docs/DEPLOY.md', 'utf8').split('## On Render')[1]).toContain('`FIELD_WRITE_FORMAT=mcs2`'); expect(fs.readFileSync('tools/deploy-env.mjs', 'utf8')).toContain("['FIELD_WRITE_FORMAT', 'mcs2']");
  });
  it('right settings: both steps, in order', () => expect(run('')).toEqual({ code: 0, out: 'MIGRATED\n', ran: 'migrate provision[--set-passwords] ' }));
  it('wrong settings: nothing runs, and it says which setting', () => expect(run(`throw new Error('REFUSING TO START: FIELD_KEYS: x');`)).toEqual({ code: 1, out: 'REFUSING TO START: FIELD_KEYS: x\n', ran: '' }));
  it('settings that could not be checked: nothing runs, and no message that could quote one', () => {
    const says = (why: string) => ({ code: 1, out: `release: the settings could not be checked (${why})\n`, ran: '' });
    for (const [thrown, why] of [[`new Error('SECRET')`, 'no code'], [`Object.assign(new Error('SECRET'), { code: 'EACCES' })`, 'EACCES'], ['null', 'no code'], ['undefined', 'no code']]) expect(run(`throw ${thrown};`), thrown).toEqual(says(why));
    expect(run(null)).toEqual(says('ERR_MODULE_NOT_FOUND'));
  });
  it('a migration fails: its exit code, and the roles are not touched', () => {
    expect(run('', 3)).toEqual({ code: 3, out: 'MIGRATED\nrelease: tools/migrate.mjs failed\n', ran: 'migrate ' });
    expect(run('', `process.kill(process.pid, 'SIGKILL');`), 'ended from outside: it has no exit code').toEqual({ code: 1, out: 'release: tools/migrate.mjs failed\n', ran: '' });
  });
  const STILL = 'release: RELEASE_WITH_KEY_PROBLEMS is still set. Take it away after this release, or it lets the next one through too.\n', ON = (v: string) => `release: RELEASE_WITH_KEY_PROBLEMS=${v}, so it goes on. Look for an open \`field_keys\` incident on the monitor.\n`;
  it.each([[{ missing: [77] }, 'need 1 key(s) that are not in FIELD_KEYS'], [{ wrong: [78, 79] }, '2 key(s) do not open the staff values'], [{ oldFormat: true }, 'older values are stored'], [{ noKey: true }, 'this server has no field key']])('keys that do not open what is stored stop it, and no key id is printed: %j', (fault, says) => {
    const r = run('', 0, `return ${JSON.stringify({ ...RIGHT, ...fault })};`);
    const lines = r.out.trimEnd().split('\n');
    expect([r.code, r.ran, lines.length, lines[1].startsWith('release: ') && lines[1].includes(says), /7[789]/.test(r.out)]).toEqual([1, 'migrate ', 3, true, false]);
    expect(lines[2]).toBe('release: see "Values that do not open" in docs/runbooks/field-key-rotation.md.');
    // a person who has read the runbook lets it through, for the reason he names; the setting is said for as long as it is there
    const env = (v: string, over = {}) => run('', 0, `return ${JSON.stringify({ ...RIGHT, ...fault, ...over })};`, { RELEASE_WITH_KEY_PROBLEMS: v });
    for (const v of ['yes', 'true', 'not-checked']) { const no = env(v); expect([no.code, no.ran, no.out.includes('knows two words')], v).toEqual([1, 'migrate ', v !== 'not-checked']); }
    for (const over of [{}, { unchecked: 2 }]) { const through = env('wrong-keys', over); expect([through.code, through.ran, through.out.endsWith(ON('wrong-keys') + STILL)]).toEqual([0, 'migrate provision[--set-passwords] ', true]); }
    for (const v of ['wrong-keys', 'not-checked']) expect(run('', 0, undefined, { RELEASE_WITH_KEY_PROBLEMS: v })).toMatchObject({ code: 0, out: 'MIGRATED\n' + STILL });
  });
  it('could not be asked: it stops, in its own words, never as a wrong key; a person can let it through', () => {
    const NOT = 'release: NOT CHECKED: whether the keys open what is stored could not be asked for every column (the database was slow or did not answer). This does not say that a key is wrong. Run the release again. If it stays, look at the database first.\n';
    for (const keys of [`throw new Error('SECRET');`, `return ${JSON.stringify({ ...RIGHT, unchecked: 2 })};`, null]) {
      const r = run('', 0, keys); expect([r.code, r.ran, r.out]).toEqual([1, 'migrate ', 'MIGRATED\n' + NOT]);
      const go = (v: string) => run('', 0, keys, { RELEASE_WITH_KEY_PROBLEMS: v }), through = go('not-checked'); expect([through.code, through.ran, through.out]).toEqual([0, 'migrate provision[--set-passwords] ', r.out + ON('not-checked') + STILL]);
      expect(go('wrong-keys').code, 'another reason than the one that is there').toBe(1);
    }
    const both = run('', 0, `return ${JSON.stringify({ ...RIGHT, missing: [77], unchecked: 2 })};`); expect([both.code, both.out.includes('that are not in FIELD_KEYS'), both.out.includes(NOT)]).toEqual([1, true, true]);
  });
  it('it does not answer: it is ended after the limit, and the release stops', () => {
    const real = fs.readFileSync('tools/release.mjs', 'utf8'), quick = real.replace('LIMIT_MS = 60_000', 'LIMIT_MS = 1_500'); expect(quick).not.toBe(real);
    const r = run('', 0, 'setInterval(() => {}, 1000); return new Promise(() => {});', {}, { 'tools/release.mjs': quick });
    expect([r.code, r.ran, r.out.includes('NOT CHECKED')]).toEqual([1, 'migrate ', true]);
  });
  it('the key check asks as the database owner, whose password this release does not change; mistyped entries of the lost list are said', () => {
    const asks = `if (process.env.PG_URL_CLINICAL !== 'postgres://owner' || process.env.PG_URL_OPERATIONAL !== 'postgres://owner') throw new Error('x'); return ${JSON.stringify({ ...RIGHT, badEntries: 2 })};`;
    const r = run('', 0, asks, { PG_URL_OWNER: 'postgres://owner' });
    expect([r.code, r.ran, r.out]).toEqual([0, 'migrate provision[--set-passwords] ', expect.stringMatching(/^MIGRATED\nrelease: 2 wrong entry or entries in config\/field-values-lost\.v0\.json were left out[^\n]*\n$/)]);
  });
  it('the build makes the bundle after the app, so the release has it', () => {
    const build = JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts.build as string;
    expect(build.indexOf('tools/build-rekey.mjs')).toBeGreaterThan(build.indexOf('vite build'));
  });
});
