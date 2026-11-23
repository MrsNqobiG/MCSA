import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L372 (quality gate on L371): evidence.test.ts made its temp folder under 'test-results/', a folder a clean checkout
 * does not have, so it failed only in a fresh integrated run. Every test that makes a temp folder must make it under the
 * OS temp directory: mkdtempSync(path.join(os.tmpdir(), ...)), never a relative literal.
 */
describe('tests make temp folders only under the OS temp directory (L372)', () => {
  it('no mkdtempSync with a relative literal path anywhere in tests/', () => {
    const bad: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); continue; }
        if (!/\.(ts|js|mjs)$/.test(e.name) || e.name === 'test-temp-dirs.test.ts') continue;
        for (const m of fs.readFileSync(p, 'utf8').matchAll(/mkdtempSync\(\s*([^,)]*)/g)) {
          if (!/os\.tmpdir\(/.test(m[1])) bad.push(`${p.split(path.sep).join('/')}: mkdtempSync(${m[1].trim()}`);
        }
      }
    };
    walk('tests');
    expect(bad).toEqual([]);
  });
});
