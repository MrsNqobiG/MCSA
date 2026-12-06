import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L909b (SvelteKit 3): only variables declared in src/env.ts reach `$env/dynamic/private`. A variable the zod schema in
 * src/lib/server/env.ts reads but src/env.ts does not declare is always undefined at runtime — for AGE_POLICY or
 * SESSION_SECRET the app refuses to start; for an optional one (FIELD_KEYS, ANTHROPIC_API_KEY) it silently reads as unset.
 */
const keysOf = (src: string, from: RegExp, to: RegExp) => {
  const start = src.search(from);
  const rest = src.slice(start);
  const block = rest.slice(0, rest.search(to));
  return [...block.matchAll(/^\s+([A-Z][A-Z0-9_]+)\s*:/gm)].map((m) => m[1]).sort();
};

describe('src/env.ts declares every variable the server reads through $env/dynamic/private', () => {
  const declared = keysOf(fs.readFileSync('src/env.ts', 'utf8'), /defineEnvVars\(\{/, /^\}\);/m);
  it('the zod schema and the Kit declaration list the same variables (plus CI and SHOWCASE)', () => {
    const schema = keysOf(fs.readFileSync('src/lib/server/env.ts', 'utf8'), /EnvSchema = /, /^\}\)/m);
    expect(schema.length).toBeGreaterThanOrEqual(17); // not vacuous
    expect(declared).toEqual([...schema, 'CI', 'SHOWCASE'].sort());
  });
  it('every NAME read from $app/env/private anywhere in src is declared', () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(ts|js|svelte)$/.test(e.name)) files.push(p); } };
    walk('src');
    const read = new Set<string>();
    const importers: string[] = [];
    for (const f of files) {
      const s = fs.readFileSync(f, 'utf8');
      // L909d: either quote style, `import { env as x }` and `import * as x` (then x.env.NAME)
      // L916: Kit 3's $app/env/private (the deprecated dynamic-private module is untyped); the old name is refused below
      expect(s.includes('$env/dynamic/'), `${f} imports the deprecated $env/dynamic module`).toBe(false);
      const m = s.match(/import \* as (\w+) from ['"]\$app\/env\/private['"]/);
      if (!s.includes('$app/env/private')) continue;
      expect(m, `${f} imports the private env in a form this test cannot read`).toBeTruthy();
      importers.push(f);
      const imported = m![1] ?? 'env';
      // L916: a plain copy of the module (`const raw = { ...privateEnv }`) is read like the module itself
      const copies = [...s.matchAll(new RegExp(`const (\\w+)[^=\\n]*= \\{ \\.\\.\\.${imported} \\}`, 'g'))].map((c) => c[1]);
      for (const name of [imported, ...copies]) {
      for (const x of s.matchAll(new RegExp(`\\b${name}(?:\\.env)?\\.([A-Z][A-Z0-9_]+)|\\b${name}\\[['"]([A-Z][A-Z0-9_]+)['"]\\]`, 'g'))) read.add(x[1] ?? x[2]);
      for (const d of s.matchAll(new RegExp(`\\{([^}]*)\\}\\s*=\\s*${name}\\b`, 'g'))) for (const k of d[1].matchAll(/\b([A-Z][A-Z0-9_]+)\b/g)) read.add(k[1]);
      }
    }
    expect(importers.length, 'not vacuous: the files that read the private env').toBeGreaterThanOrEqual(2);
    for (const k of fs.readFileSync('src/lib/server/showcase.ts', 'utf8').matchAll(/\be\.([A-Z][A-Z0-9_]+)/g)) read.add(k[1]);
    expect(read.has('CI') && read.has('SHOWCASE'), 'not vacuous: the known reads are found').toBe(true);
    expect([...read].filter((k) => !declared.includes(k))).toEqual([]);
  });
  // L916b: a test or tool that still mocks the deprecated module silently tests the REAL environment instead
  it('no test, tool or script names the deprecated $env/dynamic module', () => {
    const hits: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); } else if (/\.(ts|js|mjs)$/.test(e.name) && p !== 'tests/unit/env-declared.test.ts' && fs.readFileSync(p, 'utf8').includes('$env/dynamic')) hits.push(p); } };
    for (const d of ['tests', 'tools', 'scripts']) walk(d);
    expect(hits).toEqual([]);
  });
  it('nothing is public or inlined at build time (no secret in a bundle)', () => {
    const src = fs.readFileSync('src/env.ts', 'utf8');
    expect(src).toContain('public: false, static: false');
    expect(src).not.toMatch(/public:\s*true|static:\s*true/);
  });
});
