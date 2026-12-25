import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { OTHER_SERVER, runLimited } from '../../tools/install-browser.mjs';

/** L748: a browser download that stops answering must not hold a CI job until a person cancels it. */
const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });
const dir = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'install-browser-')); dirs.push(d); return d; };
/** a pretend installer: writes a line for each try, then does what the script says for that try */
const run = async (script: string, ms = 5_000) => {
  const d = dir();
  const said: string[] = [];
  const ok = await runLimited('bash', ['-c', `echo x >> "${d}/tries"; n=$(wc -l < "${d}/tries"); ${script}`], ms, (l) => said.push(l));
  return { ok, said, tries: fs.readFileSync(`${d}/tries`, 'utf8').trim().split('\n').length, d };
};

describe('the browser install has a time limit', () => {
  it('works first time: one try, nothing said', async () => {
    expect(await run('exit 0')).toMatchObject({ ok: true, tries: 1, said: [] });
  });
  it('23 Dec: the first try hangs, the second works', async () => {
    const r = await run('[ "$n" = 1 ] && sleep 60; exit 0', 1_000);
    expect(r).toMatchObject({ ok: true, tries: 2, said: ['install-browser: try 1 of 2: no answer after 1 s'] });
  });
  it('gives up after two tries, hung or failed', async () => {
    expect(await run('sleep 60', 500)).toMatchObject({ ok: false, tries: 2 });
    expect(await run('exit 3')).toMatchObject({ ok: false, tries: 2, said: ['install-browser: try 1 of 2: stopped with code 3', 'install-browser: try 2 of 2: stopped with code 3'] });
  });
  it('stops what the hung try had started, not only the try itself', async () => {
    const pidFile = path.join(dir(), 'pid');
    expect(await run(`[ "$n" = 1 ] || exit 0; sleep 60 & echo $! > "${pidFile}"; wait`, 1_000)).toMatchObject({ ok: true, tries: 2 });
    const pid = fs.readFileSync(pidFile, 'utf8').trim();
    // gone, or dead and waiting to be collected (state Z)
    const state = () => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1][0]; } catch { return 'gone'; } };
    await expect.poll(state).toMatch(/^(gone|Z)$/);
  });
  it('25 Dec: stops what it started as root, or in a group of its own, so apt\'s lock is free for the second try', async () => {
    const pidFile = path.join(dir(), 'pid');
    // in CI this is a real root process under sudo, as apt is; where there is no sudo, one that left the group
    const slow = `if sudo -n true 2>/dev/null; then sudo -n sh -c 'echo $$ > "${pidFile}"; exec sleep 60'; else setsid sh -c 'echo $$ > "${pidFile}"; exec sleep 60' & wait; fi`;
    expect(await run(`[ "$n" = 1 ] || exit 0; ${slow}`, 1_500)).toMatchObject({ ok: true, tries: 2 });
    const pid = fs.readFileSync(pidFile, 'utf8').trim();
    const state = () => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1][0]; } catch { return 'gone'; } };
    await expect.poll(state).toMatch(/^(gone|Z)$/);
  });
  it('25 Dec: the second try asks Ubuntu\'s own server, not the one that was too slow; other addresses are left alone', () => {
    const d = dir();
    fs.mkdirSync(path.join(d, 'sources.list.d'));
    fs.writeFileSync(path.join(d, 'apt-mirrors.txt'), 'http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\nhttp://archive.ubuntu.com/ubuntu/\tpriority:2\n');
    fs.writeFileSync(path.join(d, 'sources.list.d', 'ubuntu.sources'), 'URIs: http://azure.archive.ubuntu.com/ubuntu/\n');
    fs.writeFileSync(path.join(d, 'other.list'), 'deb https://packages.example.invalid/apt stable main\n');
    const go = () => spawnSync('sh', ['-c', OTHER_SERVER, 'sh', d], { encoding: 'utf8' });
    expect(go().status).toBe(0);
    expect(fs.readFileSync(path.join(d, 'apt-mirrors.txt'), 'utf8')).toBe('http://archive.ubuntu.com/ubuntu/\tpriority:1\nhttp://archive.ubuntu.com/ubuntu/\tpriority:2\n');
    expect(fs.readFileSync(path.join(d, 'sources.list.d', 'ubuntu.sources'), 'utf8')).toBe('URIs: http://archive.ubuntu.com/ubuntu/\n');
    expect(fs.readFileSync(path.join(d, 'other.list'), 'utf8')).toBe('deb https://packages.example.invalid/apt stable main\n');
    expect(go().status, 'nothing left to change is not an error').toBe(0);
  });
});
