import { describe, expect, it } from 'vitest';
import fs from 'node:fs';

/** F379: a browser test that waited for `document.getAnimations()` to be finished had no limit, and hung for its whole time twice in full runs. `settled()` waits the same way and gives up after 4 s. */
describe('browser tests wait for animations in one place', () => {
  it('no test file has a wait of its own', () => {
    const files = fs.readdirSync('tests/e2e', { recursive: true }).map(String).filter((f) => f.endsWith('.ts') && f !== 'settled.ts' && f !== 'axe.ts'); expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => /getAnimations\(\)[^\n]*\.finished/.test(fs.readFileSync(`tests/e2e/${f}`, 'utf8')))).toEqual([]);
    expect(fs.readFileSync('tests/e2e/settled.ts', 'utf8')).toMatch(/Promise\.race\(\[Promise\.all\(now\.map/);
  });
});
