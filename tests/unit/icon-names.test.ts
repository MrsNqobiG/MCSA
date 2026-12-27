import { describe, it, expect } from 'vitest';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EXTRA } from '../../src/lib/look/icons.extra.js';
import { FIRST } from '../../src/lib/look/icons.first.js';

// F21: a name that is not in the icon set draws an empty circle and nothing complains. Every name written in a page must exist.
describe('icons', () => {
  it('every icon name written in a page is in the set', () => {
    const used = execSync(`git grep -hoE "(<Icon [^>]*name|icon)=\\"[a-z0-9-]+\\"" -- src`, { encoding: 'utf8' }).trim().split('\n').map((l) => l.match(/"([a-z0-9-]+)"$/)![1]);
    expect(used.length).toBeGreaterThan(20);
    expect([...new Set(used)].filter((n) => !(n in FIRST) && !(n in EXTRA))).toEqual([]);
  });
  // G102: what a first visit downloads is all that these files import, without the `import()` that fetches later
  const first = () => {
    const seen = new Set<string>(), all = ['src/routes/+layout.svelte', 'src/routes/+page.svelte'];
    for (let f = all.pop(); f; f = all.pop()) {
      if (seen.has(f)) continue; seen.add(f);
      if (!/\.(svelte|js|ts)$/.test(f)) continue;
      for (const [, to] of readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s(?:[^'"]*?from\s)?['"]([^'"]+)['"]/gm)) {
        if (!/^(\$lib|\.)/.test(to)) continue;
        const at = to.startsWith('$lib') ? to.replace('$lib', 'src/lib') : join(dirname(f), to);
        const real = [at, at + '.ts', at + '.js'].find((x) => existsSync(x)); if (real) all.push(real);
      }
    }
    return [...seen];
  };
  it('a first visit downloads the base icons only, and has every icon it names', () => {
    const files = first();
    expect(files).toContain('src/lib/screens/HomeScreen.svelte'); expect(files).toContain('src/lib/look/icons.first.js');
    expect(files.filter((f) => /icons\.extra|\/Icon\.svelte|\/NotifsScreen|\/SettingsScreen|\/access-voice/.test(f))).toEqual([]);
    const named = files.filter((f) => f.endsWith('.svelte')).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<Icon [^>]*?name="([a-z0-9-]+)"/g)].map((m) => m[1]!));
    expect(named.length).toBeGreaterThan(10); expect([...named, 'calendar', 'flag', 'heart', 'star', 'user', 'spark', 'cloud', 'battery', 'house', 'buoy', 'chart', 'mail'].filter((n) => !(n in FIRST))).toEqual([]); // the last twelve are named in lists (You, Settings, the choices)
  });
});
