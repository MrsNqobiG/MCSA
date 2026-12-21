import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { variables } from '../../src/env';

/**
 * L722 (SvelteKit 3): Kit 3 exposes ONLY the variables declared in src/env.ts. A variable the app validates or reads
 * but does not declare reads as absent, silently: a required one makes the server refuse to start in production,
 * an optional one quietly turns a protection off. This test holds the two lists together.
 */
const ROOT = path.resolve(__dirname, '../..');
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** Keys of the zod EnvSchema object in src/lib/server/env.ts (two-space-indented `NAME:` lines inside z.object({...})). */
function schemaKeys(): string[] {
  const src = read('src/lib/server/env.ts');
  const start = src.indexOf('const EnvSchema = z.object({');
  const end = src.indexOf('}).superRefine', start);
  expect(start, 'EnvSchema not found').toBeGreaterThan(-1);
  expect(end, 'EnvSchema end not found').toBeGreaterThan(start);
  return [...src.slice(start, end).matchAll(/^ {2}([A-Z][A-Z0-9_]*):/gm)].map((m) => m[1]);
}

/** Every NAME read as raw.NAME / env.NAME through the private-env seam, anywhere in src. */
function seamReads(): string[] {
  const names = new Set<string>();
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) walk(rel);
      else if (/\.(ts|js|svelte)$/.test(e.name)) {
        const text = read(rel);
        if (!text.includes('private-env') && !rel.endsWith(path.join('server', 'showcase.ts'))) continue;
        // raw.X / env.X / e.X (showcase.ts takes the env as `e`), env['X'], and const { X, Y } = env
        for (const m of text.matchAll(/(?<!process\.)\b(?:raw|env|e)\.([A-Z][A-Z0-9_]*)\b/g)) names.add(m[1]);
        for (const m of text.matchAll(/\b(?:raw|env)\[['"]([A-Z][A-Z0-9_]*)['"]\]/g)) names.add(m[1]);
        for (const m of text.matchAll(/\{([^}]*)\}\s*=\s*(?:raw|env)\b/g)) for (const k of m[1].matchAll(/\b([A-Z][A-Z0-9_]*)\b/g)) names.add(k[1]);
      }
    }
  };
  walk('src');
  return [...names];
}

describe('src/env.ts declares every private variable the server uses (L722)', () => {
  const declared = Object.keys(variables);

  it('finds the schema (so this test cannot pass vacuously)', () => {
    expect(schemaKeys()).toContain('AGE_POLICY');
    expect(schemaKeys().length).toBeGreaterThan(10);
  });

  it('every key of the startup schema is declared', () => {
    expect(schemaKeys().filter((k) => !declared.includes(k))).toEqual([]);
  });

  it('every variable read through the private-env seam is declared', () => {
    expect(seamReads().filter((k) => !declared.includes(k))).toEqual([]);
  });

  it('none is public or inlined into a build', () => {
    const exposed = Object.entries(variables).filter(([, c]) => (c as { public?: boolean; static?: boolean }).public || (c as { static?: boolean }).static).map(([k]) => k);
    expect(exposed).toEqual([]);
  });
});
