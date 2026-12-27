import { describe, it, expect, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** L870: the build log is BUILD_LEDGER.md AND one file per entry in ledger/. The real audits run here on a pretend repository. */
const OLD = '# Log\n\n## L1 — an old one\n- **DEFECT:** broke\nGUARD: `there.test.ts`\n';
let dir = '';
const repo = (files: Record<string, string>, old = OLD) => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-'));
  for (const f of ['scripts/audit/ratchet.mjs', 'tools/ledger.mjs']) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.copyFileSync(f, path.join(dir, f)); }
  for (const [f, text] of Object.entries({ 'BUILD_LEDGER.md': old, 'there.test.ts': '', ...files })) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
  const r = spawnSync(process.execPath, [path.join(dir, 'scripts/audit/ratchet.mjs')], { encoding: 'utf8' });
  return { ok: r.status === 0, says: r.stdout + r.stderr };
};
afterEach(() => { if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

describe('the ratchet reads both places', () => {
  it('no ledger folder at all, and a good new entry beside a README: passes, and counts both', () => {
    expect(repo({}).says).toContain('1 ledger entries');
    const r = repo({ 'ledger/README.md': 'how', 'ledger/L2.md': '## L2 — new\n- **DEFECT:** x\nGUARD: `there.test.ts`\n' });
    expect(r.ok, r.says).toBe(true); expect(r.says).toContain('2 ledger entries; 2 record');
  });
  it.each([
    ['has no guard', '## L2 — new\n- **DEFECT:** x\n', 'L2: records a DEFECT/FINDING but has no GUARD'],
    ['has no guard, and the label is not bold', '## L2 — new\n- DEFECT: x\n', 'L2: records a DEFECT/FINDING but has no GUARD'],
    ['has no guard, and only the title says it', '## L2 — DEFECT: x\n', 'L2: records a DEFECT/FINDING but has no GUARD'],
    ['names a guard that is not there', '## L2 — new\nDEFECT: x\nGUARD: `gone.test.ts`\n', 'does not exist: gone.test.ts'],
    ['holds another number', '## L3 — new\n', 'ledger/L2.md'],
    ['holds two entries', '## L2 — new\n\n## L3 — two\n', 'ledger/L2.md'],
    ['holds no entry', 'words\n', 'ledger/L2.md'],
    ['holds words before its heading', 'DEFECT: hidden\n\n## L2 — new\n', 'ledger/L2.md']
  ])('a new file that %s fails', (_why, text, says) => {
    const r = repo({ 'ledger/L2.md': text });
    expect(r.ok).toBe(false); expect(r.says).toContain(says);
  });
  it('an F or G entry is its own file; one that hides a second entry inside it fails', () => {
    expect(repo({ 'ledger/F9.md': '## F9 — new\nDEFECT: x\nGUARD: `there.test.ts`\n' }).says).toContain('2 ledger entries; 2 record');
    expect(repo({ 'ledger/F9.md': '## F9 — new\n\n### G9 — another\n' })).toMatchObject({ ok: false, says: expect.stringContaining('ledger/F9.md') });
    expect(repo({ 'ledger/F1.md': '## F1 — again\n' }, OLD + '\n### F1 — under L1\n')).toMatchObject({ ok: false, says: expect.stringContaining('F1 is already in BUILD_LEDGER.md') });
  });
  it('a number the old log already holds, and a file with another name, fail', () => {
    expect(repo({ 'ledger/L1.md': '## L1 — again\n' })).toMatchObject({ ok: false, says: expect.stringContaining('L1 is already in BUILD_LEDGER.md') });
    expect(repo({ 'ledger/notes.md': '## L2 — new\n' })).toMatchObject({ ok: false, says: expect.stringContaining('ledger/notes.md') });
  });
  it('the old log is checked as before: a bold label needs a guard, a plain one is not counted', () => {
    expect(repo({}, '## L1 — old\n- **DEFECT:** x\n').ok).toBe(false);
    expect(repo({}, '## L1 — old\n- DEFECT: x\n').ok).toBe(true);
  });
});
