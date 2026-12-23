import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * L739: `npm run convert:mockup` was broken on main from 8 Dec and nothing noticed, because every test read the
 * generated files or the tool's text and none RAN it. This runs it, in a temp copy of its inputs (it deletes and
 * rewrites its output folder, so it must never run on the repository itself from a test).
 */
const OUT = 'src/lib/mockup';
const SCREENS = 'src/lib/screens';
const CONSENT = `${SCREENS}/ConsentScreen.svelte`;
const HTML = 'docs/MCSA_App_-_Offline.html';
let dir: string;

const at = (p: string) => path.join(dir, p);
const run = () => {
  const r = spawnSync(process.execPath, [at('tools/convert-mockup.mjs')], { encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr };
};
/** runs the converter with one file changed, then puts the file back */
const withChange = (file: string, from: string, to: string) => {
  const was = fs.readFileSync(at(file), 'utf8');
  expect(was.split(from).length - 1, `${file} must hold the text this test changes, once`).toBe(1);
  fs.writeFileSync(at(file), was.replace(from, () => to));
  try { return run(); } finally { fs.writeFileSync(at(file), was); }
};

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-convert-'));
  for (const p of ['tools/convert-mockup.mjs', 'tools/palette.mjs', HTML, 'docs/extracted/tokens.json', 'docs/extracted/overrides', SCREENS]) {
    fs.cpSync(p, at(p), { recursive: true });
  }
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('convert:mockup runs, and its output is what is committed (L739)', () => {
  it('passes, and writes exactly the files in src/lib/mockup', () => {
    const r = run();
    expect(r.status, r.out).toBe(0);
    const files = fs.readdirSync(OUT).sort();
    expect(fs.readdirSync(at(OUT)).sort()).toEqual(files);
    for (const f of files) {
      const same = fs.readFileSync(at(`${OUT}/${f}`), 'utf8') === fs.readFileSync(`${OUT}/${f}`, 'utf8');
      expect(same, `${OUT}/${f} differs from what the converter writes: run npm run convert:mockup, never edit it by hand`).toBe(true);
    }
  });
});

describe('the A2b link is the only link excused, and only while its buttons are there (L739)', () => {
  it('fails if the button to the full notice goes', () => {
    const r = withChange(CONSENT, 'data-action="consentNotice"', '');
    expect(r.status).toBe(1);
    expect(r.out).toContain('what replaces it is missing: data-action="consentNotice"');
  });
  it('fails if the design\'s A2b block gains a second link to the same address', () => {
    const words = 'What each one means';
    const r = withChange(HTML, words, `${words} <a href=\\"#\\">another</a>`);
    expect(r.status).toBe(1);
    expect(r.out).toContain('does not have exactly that one link with that address');
  });
  it('still fails for anything else a rebuilt screen loses, on A2b and on another screen', () => {
    const a2b = withChange(CONSENT, 'data-action="goAvatar"', '');
    expect(a2b.status).toBe(1);
    expect(a2b.out).toContain('ConsentScreen is missing what the design\'s A2b Your data, your call block has: data-action="goAvatar"');
    const s1 = withChange(`${SCREENS}/SettingsScreen.svelte`, 'href="/access"', 'href="/"');
    expect(s1.status).toBe(1);
    expect(s1.out).toMatch(/SettingsScreen is missing what the design's S1 Settings block has: href="\/access"/);
  });
});
