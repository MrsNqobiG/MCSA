// K2: CVE-2026-128120 (SvelteKit remote functions `form` DoS) is accepted in .trivyignore.yaml only because the app
// uses no remote functions. This fails the moment one appears, so the exception can't outlive its reason.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk('src');

describe('no SvelteKit remote functions while CVE-2026-128120 is ignored', () => {
  it('no *.remote.* file', () => expect(files.filter((f) => /\.remote\.[jt]s$/.test(f))).toEqual([]));
  it("no import from '$app/server'", () => expect(files.filter((f) => /\.(svelte|[jt]s)$/.test(f) && fs.readFileSync(f, 'utf8').includes("'$app/server'"))).toEqual([]));
  it('the exception still names its reason and expiry', () => {
    const y = fs.readFileSync('.trivyignore.yaml', 'utf8');
    expect(y).toMatch(/CVE-2026-128120/);
    expect(y).toMatch(/expired_at: 20\d\d-\d\d-\d\d/);
  });
});
