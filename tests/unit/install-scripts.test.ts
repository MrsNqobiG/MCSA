import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L932 (SSDF PW.4, SLSA: gap S3): no dependency runs its own install script in CI or in the image build, so a compromised
 * package's postinstall never runs with the job's token. argon2 (the one production package with an install script)
 * loads its bundled prebuilt binary; verified on a clean `npm ci --ignore-scripts` (hash + verify).
 */
const files = ['Dockerfile', ...fs.readdirSync('.github/workflows').filter((f) => f.endsWith('.yml')).map((f) => `.github/workflows/${f}`)];

describe('installs never run dependency scripts (L932)', () => {
  for (const f of files) {
    it(f, () => {
      const lines = fs.readFileSync(f, 'utf8').split('\n').filter((l) => /\bnpm (ci|install|i)\b/.test(l) && !/^\s*#/.test(l));
      for (const l of lines) expect(l, `${f}: ${l.trim()}`).toMatch(/--ignore-scripts\b/);
    });
  }
  it('the lockfile still names only the install scripts this was checked against', () => {
    const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')) as { packages: Record<string, { hasInstallScript?: boolean }> };
    const withScripts = Object.entries(lock.packages).filter(([, v]) => v.hasInstallScript).map(([k]) => k).sort();
    expect(withScripts, 'a new package with an install script: check it works without one, then add it here').toEqual(['node_modules/argon2', 'node_modules/fsevents']);
  });
});
