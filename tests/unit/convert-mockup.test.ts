import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** F26: F25 changed a screen's words without telling the converter, so it could no longer run, and nothing said so. */
describe('tools/convert-mockup.mjs', () => {
  it('runs, and makes exactly the files in src/lib/mockup', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'convert-'));
    try {
      execFileSync('node', ['tools/convert-mockup.mjs'], { env: { ...process.env, CONVERT_OUT: out }, stdio: 'pipe' });
      const made = fs.readdirSync(out).sort();
      expect(made).toEqual(fs.readdirSync('src/lib/mockup').sort());
      for (const f of made) expect(fs.readFileSync(path.join(out, f), 'utf8') === fs.readFileSync(path.join('src/lib/mockup', f), 'utf8'), f).toBe(true);
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
});
