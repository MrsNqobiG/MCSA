import { describe, it, expect } from 'vitest';
import { plan } from '../../tools/mutation-modules.mjs';

/**
 * Workflow v2 §5: mutation-test only the files a unit changed. plan() maps changed paths to the curated
 * modules in tools/mutation-run.mjs and names every changed source file it can NOT test, so a gap is
 * reported, never silently skipped.
 */
const MODULES = {
  triage: { file: 'src/lib/server/triage.ts', tests: [] },
  lexicon: { file: 'src/lib/lexicon.js', tests: [] }
};

describe('mutation-changed plan()', () => {
  it('maps a changed module file to its module key, once', () => {
    const p = plan(['src/lib/server/triage.ts', 'src/lib/server/triage.ts'], MODULES);
    expect(p.modules).toEqual(['triage']);
    expect(p.untested).toEqual([]);
  });

  it('normalises Windows separators', () => {
    expect(plan(['src\\lib\\lexicon.js'], MODULES).modules).toEqual(['lexicon']);
  });

  it('lists changed source files with no module as untested, never drops them', () => {
    const p = plan(['src/lib/server/posts.ts', 'src/routes/+page.svelte', 'src/lib/lexicon.js'], MODULES);
    expect(p.modules).toEqual(['lexicon']);
    expect(p.untested).toEqual(['src/lib/server/posts.ts', 'src/routes/+page.svelte']);
  });

  it('ignores non-source changes (tests, docs, config, ledger)', () => {
    const p = plan(['tests/unit/x.test.ts', 'BUILD_LEDGER.md', 'config/a.json', 'src/lib/x.d.ts', 'src/lib/y.test.ts'], MODULES);
    expect(p).toEqual({ modules: [], untested: [] });
  });
});

describe('mutation-changed CLI (L902a)', () => {
  it('runs when called (never a silent no-op that exits 0)', async () => {
    const { execFileSync } = await import('node:child_process');
    const out = execFileSync(process.execPath, ['tools/mutation-changed.mjs', '--dry-run', '--base', 'HEAD'], { encoding: 'utf8' });
    expect(out).toMatch(/^mutation-changed: base HEAD \([0-9a-f]{7}\); modules to run: /);
  });
});
