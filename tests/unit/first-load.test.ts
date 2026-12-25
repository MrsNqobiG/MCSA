import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

/**
 * first-load.cjs is the one reader of the client build that both bundle-budget and .size-limit.cjs use (operator,
 * 20 Dec 2026: "Measure first load"). These cases pin what a first visit to "/" downloads: shell + that route and their
 * static imports and CSS, never a lazy route's code.
 */
const { firstLoadFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs');
const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

function fakeRoot(withBuild = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'first-load-'));
  dirs.push(root);
  if (!withBuild) return root;
  const client = path.join(root, '.svelte-kit', 'output', 'client');
  fs.mkdirSync(path.join(client, '.vite'), { recursive: true });
  fs.writeFileSync(path.join(client, '.vite', 'manifest.json'), JSON.stringify({
    'kit/entry.js': { file: 'entry/start.js', isEntry: true, imports: ['_rt.js'] },
    'gen/app.js': { file: 'entry/app.js', isEntry: true, imports: ['_rt.js'] },
    '_rt.js': { file: 'chunks/rt.js', css: ['assets/rt.css'] },
    'gen/nodes/0.js': { file: 'nodes/0.js', isEntry: true, css: ['assets/layout.css'] },
    'gen/nodes/1.js': { file: 'nodes/1.js', isEntry: true },
    'gen/nodes/2.js': { file: 'nodes/2.js', isEntry: true, imports: ['_home.js'], dynamicImports: ['_lazy.js'] },
    'gen/nodes/3.js': { file: 'nodes/3.js', isEntry: true, imports: ['_big.js'], css: ['assets/heavy.css'] },
    '_home.js': { file: 'chunks/home.js' },
    '_lazy.js': { file: 'chunks/lazy.js' },
    '_big.js': { file: 'chunks/big.js' }
  }));
  const gen = path.join(root, '.svelte-kit', 'generated', 'build', 'client-optimized');
  fs.mkdirSync(gen, { recursive: true });
  fs.writeFileSync(path.join(gen, 'app.js'), `export const nodes = [];\nexport const dictionary = {\n\t\t"/": [~2],\n\t\t"/heavy": [3]\n\t};\n\nexport const hooks = {};\n`);
  return root;
}
const rel = (root: string, files: string[]) => files.map((f) => path.relative(path.join(root, '.svelte-kit', 'output', 'client'), f)).sort();

describe('first-load.cjs (size-limit and bundle-budget share it)', () => {
  it('lists the shell, the route and their static imports and CSS for "/" (the root error page, node 1, loads at start too)', () => {
    const root = fakeRoot();
    const f = firstLoadFiles(root, '/');
    expect(rel(root, f.js)).toEqual(['chunks/home.js', 'chunks/rt.js', 'entry/app.js', 'entry/start.js', 'nodes/0.js', 'nodes/1.js', 'nodes/2.js']);
    expect(rel(root, f.css)).toEqual(['assets/layout.css', 'assets/rt.css']);
  });

  it('leaves out dynamic imports and other routes', () => {
    const root = fakeRoot();
    const f = firstLoadFiles(root, '/');
    const all = rel(root, [...f.js, ...f.css]);
    for (const lazy of ['chunks/lazy.js', 'chunks/big.js', 'nodes/3.js', 'assets/heavy.css']) expect(all).not.toContain(lazy);
  });

  it('never reads a stale kit 2 route dictionary (generated/client-optimized) in place of kit 3\'s', () => {
    const root = fakeRoot();
    const kit3 = path.join(root, '.svelte-kit', 'generated', 'build', 'client-optimized');
    const kit2 = path.join(root, '.svelte-kit', 'generated', 'client-optimized');
    fs.mkdirSync(kit2, { recursive: true });
    fs.renameSync(path.join(kit3, 'app.js'), path.join(kit2, 'app.js'));
    expect(() => firstLoadFiles(root, '/')).toThrow(/no client build/);
  });

  it('fails loudly on an unknown route or a missing build, so size-limit never measures nothing', () => {
    expect(() => firstLoadFiles(fakeRoot(), '/nowhere')).toThrow(/no route \/nowhere/);
    expect(() => firstLoadFiles(fakeRoot(false), '/')).toThrow(/no client build/);
  });
});
