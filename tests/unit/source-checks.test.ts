import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L807: checks that read a module's own text. They live here, not beside its database tests, because the tool that
 * plants bugs rewrites that text: there they failed before the first bug was planted, and the module got no score.
 */
describe('what the source of a module says', () => {
  it('direct messages never name the clinical store, and the age rule is checked', () => {
    const src = (fs.readFileSync('src/lib/server/dm.ts', 'utf8') + fs.readFileSync('src/lib/server/talk.ts', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/clinical|review_items|analytics/);
    expect(src).toContain("AGE_POLICY !== '18_PLUS'");
    expect(src).toContain("attest_18_plus");
  });

  it('every audit read the clinical records guard DECIDES on goes through the test switch (source check)', () => {
    const src = fs.readFileSync('src/lib/server/decrypt-guard.ts', 'utf8');
    const direct = [...src.matchAll(/getPool\('audit'\)/g)].map((m) => src.slice(0, m.index).split('\n').length);
    // one inside auditDb() itself, one in decryptMonitor() (the admin screen's counts, not a decision)
    expect(direct).toHaveLength(2);
    expect(src.slice(src.indexOf('function auditDb()'), src.indexOf('function auditDb()') + 200)).toContain("getPool('audit')");
    // the whole decryptMonitor body, not a fixed window (L372 made its query longer)
    const mon = src.indexOf('export async function decryptMonitor');
    expect(src.slice(mon, src.indexOf('\n}\n', mon))).toContain("getPool('audit')");
  });

  it('no test the bug-planting tool runs reads the text of the file it measures', () => {
    const tool = fs.readFileSync('tools/mutation-run.mjs', 'utf8'), bad: string[] = [];
    const list = [...tool.matchAll(/file: '([^']+)', tests: \[([^\]]*)\]/g)];
    expect(list.length).toBeGreaterThan(15);
    for (const [, file, tests] of list) {
      const names = [...tests.matchAll(/\b([TU])\('([^']+)'\)/g)].map((m) => `tests/${m[1] === 'T' ? 'tier1' : 'unit'}/${m[2]}.test.ts`);
      expect(names.length, file).toBeGreaterThan(0);
      for (const n of names) if (new RegExp(`readFileSync\\([^)]*${file.replace(/[.]/g, '\\.')}`).test(fs.readFileSync(n, 'utf8'))) bad.push(`${n} reads ${file}`);
    }
    expect(bad).toEqual([]);
  });
});
