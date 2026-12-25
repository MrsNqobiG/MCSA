import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** F61: the generator had stopped working on main and nothing said so. It must run, and give exactly what is committed. */
describe('the mock-up converter', () => {
  it('runs, and its output is the committed src/lib/mockup, byte for byte', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'convert-'));
    const out = path.join(dir, 'mockup');
    try {
      execFileSync(process.execPath, ['tools/convert-mockup.mjs'], { env: { ...process.env, CONVERT_OUT: out }, stdio: 'pipe' });
      const kept = 'src/lib/mockup';
      expect(readdirSync(out).sort()).toEqual(readdirSync(kept).sort());
      const lf = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
      for (const f of readdirSync(out)) expect(lf(path.join(out, f)) === lf(path.join(kept, f)), `${f} differs: run npm run convert:mockup`).toBe(true);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 60_000);
});

/** L743: the converter excuses that one dead link by name, and only while the two buttons that replace it are there. */
describe('the A2b link is the only link excused', () => {
  const CONSENT = 'src/lib/screens/ConsentScreen.svelte';
  const HTML = 'docs/MCSA_App_-_Offline.html';
  let dir: string;
  // a temp copy, because these tests change what the converter reads
  beforeAll(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), 'convert-in-'));
    for (const p of ['tools/convert-mockup.mjs', 'tools/palette.mjs', HTML, 'docs/extracted/tokens.json', 'docs/extracted/overrides', 'src/lib/screens']) cpSync(p, path.join(dir, p), { recursive: true });
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  /** what the converter says with one text changed in one file; the file is put back after */
  const failsWith = (file: string, from: string, to: string) => {
    const at = path.join(dir, file);
    const was = readFileSync(at, 'utf8');
    expect(was.split(from).length - 1, `${file} must hold the text this test changes, once`).toBe(1);
    writeFileSync(at, was.replace(from, () => to));
    try {
      const r = spawnSync(process.execPath, [path.join(dir, 'tools/convert-mockup.mjs')], { encoding: 'utf8', env: { ...process.env, CONVERT_OUT: path.join(dir, 'out') } });
      expect(r.status, r.stdout + r.stderr).toBe(1);
      return r.stderr;
    } finally { writeFileSync(at, was); }
  };

  it('fails if either button that replaces it goes', () => {
    for (const button of ['data-action="consentExplain"', 'data-action="consentNotice"']) expect(failsWith(CONSENT, button, '')).toContain(`what replaces it is missing: ${button}`);
  }, 60_000);
  it("fails if the design's A2b block gains a second link to the same address", () => {
    const words = 'What each one means';
    expect(failsWith(HTML, words, `${words} <a href=\\"#\\">another</a>`)).toContain('does not have exactly that one link with that address');
  }, 60_000);
  it('still fails for anything else a rebuilt screen loses, on A2b and on another screen', () => {
    expect(failsWith(CONSENT, 'data-action="goAvatar"', '')).toContain('ConsentScreen is missing what the design\'s A2b Your data, your call block has: data-action="goAvatar"');
    expect(failsWith('src/lib/screens/SettingsScreen.svelte', 'href="/access"', 'href="/"')).toContain('SettingsScreen is missing what the design\'s S1 Settings block has: href="/access"');
  }, 60_000);
});
