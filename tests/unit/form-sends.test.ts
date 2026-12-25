import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/** F215 — every form keeps his words when nothing gets through: no page uses the framework's own `enhance`, and no server-only page leaves the guard out. */
const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
describe('forms with no signal', () => {
  it('only $lib/enhance uses the framework’s own', () => {
    const direct = files('src').filter((f) => /\.(svelte|ts|js)$/.test(f) && /import \{[^}]*\benhance\b[^}]*\} from '\$app\/forms'/.test(fs.readFileSync(f, 'utf8')));
    expect(direct).toEqual([path.join('src', 'lib', 'enhance.ts')]);
  });
  it('a page with no app code and a form carries the guard', () => {
    const plain = files('src/routes').filter((f) => f.endsWith('+page.svelte') && /method="POST"/.test(fs.readFileSync(f, 'utf8')))
      .filter((f) => ['+page.server.ts', '+page.ts'].some((n) => { const p = path.join(path.dirname(f), n); return fs.existsSync(p) && /csr = false/.test(fs.readFileSync(p, 'utf8')); }));
    expect(plain.length).toBeGreaterThan(20);
    expect(plain.filter((f) => !/<PlainForms \/>/.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
  });
});
