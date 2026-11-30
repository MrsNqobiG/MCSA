import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L909c (L909b gate, fidelity): build-only tools must never be in the runtime tree. The production image keeps exactly
 * what `npm prune --omit=dev` keeps, and the CI runtime audit (`npm audit --omit=dev`) reads the same set; a build tool
 * listed under dependencies ships the Vite/Rolldown toolchain and native binaries to production for no use.
 */
const BUILD_ONLY = ['vite', 'rolldown', '@sveltejs/vite-plugin-svelte', 'svelte', '@sveltejs/kit', 'vitest', '@playwright/test'];

describe('runtime dependency tree', () => {
  const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')) as { packages: Record<string, { dev?: boolean }> };
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { dependencies?: Record<string, string> };
  it('no build-only tool is a runtime dependency (package.json)', () => {
    expect(Object.keys(pkg.dependencies ?? {}).filter((n) => BUILD_ONLY.includes(n))).toEqual([]);
  });
  it('no build-only tool is in the runtime tree (package-lock.json)', () => {
    const present = BUILD_ONLY.filter((n) => lock.packages[`node_modules/${n}`]);
    expect(present.length).toBeGreaterThanOrEqual(4); // not vacuous
    expect(present.filter((n) => !lock.packages[`node_modules/${n}`].dev)).toEqual([]);
  });
});
