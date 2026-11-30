import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L909d (L909b gate): the ASVS map cites src/hooks.server.ts by line for each security header. A row that names a
 * header must cite a line (or range) that really sets it; L909c's repointing missed one (Permissions-Policy cited at the
 * load-shed response). Rows naming no header are not checked (their keyword is not mechanical).
 */
const HEADERS: [RegExp, string][] = [
  [/\bHSTS\b|Strict-Transport-Security/, 'Strict-Transport-Security'],
  [/nosniff/, 'nosniff'],
  [/X-Frame-Options/, 'X-Frame-Options'],
  [/Referrer-Policy/, 'Referrer-Policy'],
  [/Permissions-Policy/, 'Permissions-Policy']
];

describe('ASVS map: src/hooks.server.ts header cites point at the header', () => {
  const hooks = fs.readFileSync('src/hooks.server.ts', 'utf8').split('\n');
  const rows = fs.readFileSync('docs/standards/asvs-5.0-map.md', 'utf8').split('\n');
  const checked: string[] = [];
  for (const row of rows) {
    for (const m of row.matchAll(/src\/hooks\.server\.ts:(\d+)(?:-(\d+))?`[^`]*?/g)) {
      const from = Number(m[1]), to = Number(m[2] ?? m[1]);
      // the header named just BEFORE this cite in the same row (the cite's own claim)
      const before = row.slice(Math.max(0, (m.index ?? 0) - 120), m.index);
      const hit = HEADERS.filter(([re]) => re.test(before)).pop();
      if (!hit) continue;
      checked.push(`${hit[1]}@${from}`);
      it(`${hit[1]} at src/hooks.server.ts:${from}${to !== from ? '-' + to : ''}`, () => {
        expect(hooks.slice(from - 1, to).join('\n')).toContain(hit[1]);
      });
    }
  }
  it('checks the header cites (not vacuous)', () => { expect(checked.length).toBeGreaterThanOrEqual(5); });
});

// L909g (L909 review-mode gate): the vite.config.ts CSP cites went stale in the same loop that moved them
describe('ASVS map: vite.config.ts CSP cites point at the directive', () => {
  const vc = fs.readFileSync('vite.config.ts', 'utf8').split('\n');
  const rows = fs.readFileSync('docs/standards/asvs-5.0-map.md', 'utf8').split('\n');
  const DIRECTIVES = ['frame-ancestors', 'connect-src', 'object-src', 'base-uri', 'script-src', 'default-src', 'form-action'];
  let n = 0;
  for (const row of rows) for (const m of row.matchAll(/vite\.config\.ts:(\d+)(?:-(\d+))?/g)) {
    const from = Number(m[1]), to = Number(m[2] ?? m[1]);
    const before = row.slice(Math.max(0, (m.index ?? 0) - 100), m.index);
    const named = DIRECTIVES.filter((d) => before.includes(d)).pop();
    const want = to > from ? 'csp: {' : named;
    if (!want) continue;
    n++;
    it(`${want} at vite.config.ts:${from}${to > from ? '-' + to : ''}`, () => {
      expect(vc.slice(from - 1, to).join('\n')).toContain(to > from ? 'csp: {' : `'${want}'`);
    });
  }
  it('checks the cites (not vacuous)', () => { expect(n).toBeGreaterThanOrEqual(3); });
});
