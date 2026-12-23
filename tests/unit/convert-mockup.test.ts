import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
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
