import { describe, it, expect } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { EXTRA } from '../../src/lib/look/icons.extra.js';

// F21: a name that is not in the icon set draws an empty circle and nothing complains. Every name written in a page must exist.
describe('icons', () => {
  it('every icon name written in a page is in the set', () => {
    const set = JSON.parse(readFileSync('src/lib/look/Icon.svelte', 'utf8').match(/const P = (\{.*\});/)![1]) as Record<string, unknown>;
    const used = execSync(`git grep -hoE "(<Icon [^>]*name|icon)=\\"[a-z0-9-]+\\"" -- src`, { encoding: 'utf8' }).trim().split('\n').map((l) => l.match(/"([a-z0-9-]+)"$/)![1]);
    expect(used.length).toBeGreaterThan(20);
    expect([...new Set(used)].filter((n) => !(n in set) && !(n in EXTRA))).toEqual([]);
  });
});
