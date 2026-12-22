import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * GC16 — the skip gate itself. Playwright names a spec file relative to its testDir, the reviewed list names it from the
 * repo root, and the two were compared as they were: no listed skip ever matched. The reports here are in Playwright's
 * own shape, and the entries are the real list's, so a listed skip passes and nothing else does.
 */
const listed = JSON.parse(fs.readFileSync('config/e2e-skips.v0.json', 'utf8')).allowed as { file: string; title: string; project?: string }[];
type T = { file: string; title: string; project: string; status: string };
function gate(tests: T[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skips-'));
  const file = path.join(dir, 'r.json');
  fs.writeFileSync(file, JSON.stringify({ suites: tests.map((t) => ({ title: t.file, file: t.file, specs: [{ title: t.title, file: t.file, tests: [{ projectName: t.project, status: t.status }] }] })) }));
  const r = spawnSync(process.execPath, ['scripts/audit/e2e-skips.mjs', file], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true });
  return { code: r.status, out: r.stdout };
}
const base = (f: string) => f.replace('tests/e2e/', '');
const ok: T = { file: 'health.spec.ts', title: 'fine', project: 'chromium', status: 'expected' };

describe('the browser-test skip gate', () => {
  it('every listed skip is accepted, named the way Playwright names it', () => {
    expect(listed.length).toBeGreaterThan(0);
    for (const a of listed) {
      const r = gate([ok, { file: base(a.file), title: a.title, project: a.project ?? 'firefox', status: 'skipped' }]);
      expect(r.code, r.out).toBe(0);
      expect(r.out).toContain('1 listed skips');
    }
  });
  it('the same test skipped in another browser, failed, or in a file with a similar name still fails', () => {
    const a = listed.find((x) => x.project === 'firefox')!;
    const t: T = { file: base(a.file), title: a.title, project: 'firefox', status: 'skipped' };
    expect(gate([ok, { ...t, project: 'chromium' }]).code).toBe(1);
    expect(gate([ok, { ...t, status: 'unexpected' }]).code).toBe(1);
    expect(gate([ok, { ...t, status: 'flaky' }]).code).toBe(1);
    expect(gate([ok, { ...t, file: 'x-' + t.file }]).code).toBe(1);
    expect(gate([ok, { ...t, title: 'zzz not listed' }]).code).toBe(1);
  });
});
