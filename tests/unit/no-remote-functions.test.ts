// K2 then G17: CVE-2026-128120 (SvelteKit remote functions `form` DoS) was accepted in .trivyignore.yaml while the app
// ran kit 2. Kit 3 fixes it (affected: <= 3.1.0) and the acceptance is removed. The app still uses no remote functions,
// and this fails if kit drops back into the affected range or the old exception is quietly re-added.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk('src');

describe('no SvelteKit remote functions; CVE-2026-128120 fixed, not ignored', () => {
  it('no *.remote.* file', () => expect(files.filter((f) => /\.remote\.[jt]s$/.test(f))).toEqual([]));
  it("no import from '$app/server'", () => expect(files.filter((f) => /\.(svelte|[jt]s)$/.test(f) && fs.readFileSync(f, 'utf8').includes("'$app/server'"))).toEqual([]));
  it('the installed kit is outside the affected range (fixed after 3.1.0)', () => {
    const v = JSON.parse(fs.readFileSync('node_modules/@sveltejs/kit/package.json', 'utf8')).version as string;
    const [maj, min, pat] = v.split(/[.-]/).map(Number);
    expect(maj > 3 || (maj === 3 && (min > 1 || (min === 1 && pat > 0))), `@sveltejs/kit ${v}`).toBe(true);
  });
  it('the old exception is not re-added to .trivyignore.yaml', () => {
    const y = fs.readFileSync('.trivyignore.yaml', 'utf8');
    expect(y).not.toMatch(/^\s*- id: CVE-2026-128120/m);
  });
});
