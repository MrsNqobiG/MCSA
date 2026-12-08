import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/** L930e: the STPA audit must not let a row drop out because its id has an unexpected form, and reads lettered ids. */
const real = fs.readFileSync('docs/safety/stpa-crisis-path.md', 'utf8');
const run = (doc: string) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stpa-'));
  const f = path.join(dir, 'stpa.md');
  fs.writeFileSync(f, doc);
  const r = spawnSync(process.execPath, ['scripts/audit/stpa-trace.mjs'], { env: { ...process.env, STPA_DOC: f }, encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  return { code: r.status, out: r.stdout + r.stderr };
};
const extra = (row: string) => real.replace(/(\| UCA-22c \|[^\n]*\n)/, `$1${row}\n`);

describe('stpa-trace (L930e)', () => {
  it('passes on the real table', () => {
    expect(run(real).code).toBe(0);
  });
  it('a lettered row with neither GUARD nor OPEN fails', () => {
    const r = run(extra('| UCA-99a | Server | X | P: y | H1 | nothing named |'));
    expect(r.code).toBe(1);
    expect(r.out).toContain('UCA-99a: no GUARD: and no OPEN:');
  });
  it('a row whose id the parser cannot read fails instead of dropping out', () => {
    const r = run(extra('| UCA-3.1 | Server | X | P: y | H1 | GUARD: tests/unit/stpa-trace.test.ts |'));
    expect(r.code).toBe(1);
    expect(r.out).toContain('have an id the audit cannot read');
  });
});
