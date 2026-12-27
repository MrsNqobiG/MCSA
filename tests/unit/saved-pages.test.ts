// Operator, 23 Dec 2026 ("Save only those pages"): his phone saves Home and the pages that work with no signal, and nothing else.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { routes, needsSignal } = JSON.parse(fs.readFileSync('config/saved-pages.v0.json', 'utf8')) as { routes: string[]; needsSignal: Record<string, string> };
const STAFF = /^\/(admin|expert|moderate|review|verify|mfa|signin|recover|care)(\/|$)/;
const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
const pageFile = (route: string) => ['+page.svelte', '+page@.svelte'].map((f) => path.join('src/routes', route, f)).find((f) => fs.existsSync(f));

/** Every file of ours a page imports, however deep; server files never reach a phone. */
function reach(file: string): Set<string> {
  const seen = new Set<string>();
  const todo = [path.normalize(file)];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f) || f.includes(`${path.sep}server${path.sep}`)) continue;
    seen.add(f);
    for (const [, spec] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]((?:\$lib\/|\.)[^'"]+)['"]/g)) {
      const base = spec.startsWith('$lib/') ? path.join('src/lib', spec.slice(5)) : path.join(path.dirname(f), spec);
      const hit = [base, `${base}.ts`, `${base}.js`, base.replace(/\.js$/, '.ts'), path.join(base, 'index.js'), path.join(base, 'index.ts')].find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
      if (hit && /\.(ts|js|svelte)$/.test(hit)) todo.push(path.normalize(hit));
    }
  }
  return seen;
}

const asksServerFirst = (route: string) => {
  const f = path.join('src/routes', route, '+page.server.ts');
  return fs.existsSync(f) && /export (const|async function|function) load\b/.test(fs.readFileSync(f, 'utf8'));
};

describe('the pages saved on his phone', () => {
  it('each one exists, once', () => {
    expect(new Set(routes).size).toBe(routes.length);
    expect(routes.filter((r) => !pageFile(r))).toEqual([]);
  });
  it('holds Home and every page the worker opens from cold', () => {
    const cold = JSON.parse((sw.match(/const PRECACHED_PAGES = (\[[^\]]*\]);/)?.[1] ?? '[]').replace(/'/g, '"')) as string[];
    expect(cold.length).toBeGreaterThan(20);
    for (const r of ['/', ...cold, '/tools/[id]']) expect(routes, r).toContain(r);
  });
  it('holds every page that keeps something on the phone or in the queue: without its scripts, his words there would have no page', () => {
    const missing: string[] = [];
    let found = 0;
    for (const f of fs.globSync('src/routes/**/+page.svelte')) {
      const files = reach(f);
      if (![...files].some((x) => /src[\\/]lib[\\/](private-store\.js|offline-queue\.js|waiting-list\.ts)$/.test(x))) continue;
      found++;
      const route = '/' + path.relative('src/routes', path.dirname(f)).split(path.sep).join('/');
      if (!routes.includes(route) && !asksServerFirst(route)) missing.push(route);
    }
    expect(found).toBeGreaterThan(40);
    expect(missing).toEqual([]);
  });
  it('a page that never asks the server is saved, or named with the reason it needs signal (review of F52: 14 such pages had been missed)', () => {
    const unplaced: string[] = [];
    for (const f of fs.globSync('src/routes/**/+page.svelte')) {
      const route = '/' + path.relative('src/routes', path.dirname(f)).split(path.sep).join('/');
      if (STAFF.test(route) || routes.includes(route) || route in needsSignal || fs.existsSync(path.join(path.dirname(f), '+page.server.ts'))) continue;
      if (!/fetch\(|\/api\/|-client['"]|PageState/.test(fs.readFileSync(f, 'utf8'))) unplaced.push(route);
    }
    expect(unplaced).toEqual([]);
    expect(Object.entries(needsSignal).filter(([r, why]) => !pageFile(r) || !why || routes.includes(r))).toEqual([]);
  });
  it('never a page that asks the server before it opens: its scripts would be saved for nothing (Home is kept whole, L414)', () => {
    expect(routes.filter((r) => r !== '/' && asksServerFirst(r))).toEqual([]);
    expect(asksServerFirst('/privacy/receipts')).toBe(true);
  });
  it('never a staff, sign-in or recovery page', () => {
    expect(routes.filter((r) => STAFF.test(r))).toEqual([]);
  });
  it('leaves out the staff screens Home can open, by names that exist, and never a help screen (L1117)', () => {
    const { staffScreens } = JSON.parse(fs.readFileSync('config/saved-pages.v0.json', 'utf8')) as { staffScreens: string[] };
    const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
    expect(staffScreens).toHaveLength(4);
    for (const way of ['ExpertDash', 'ModQueue']) expect(staffScreens.join(), `${way} leads to a man in distress`).not.toContain(way);
    for (const f of staffScreens) {
      expect(f).toMatch(/\/(Session|Pro(?!file))\w+\.svelte$/);
      expect(phone, f).toContain(`import('../screens/${path.basename(f)}')`); // renamed or drawn at once, it would be saved again unnoticed
    }
  });
  it('the worker saves that list, and never adds a script it was asked for later', () => {
    expect(sw).toContain("import savedFiles, { first, write } from 'virtual:saved-files'");
    expect(sw).toMatch(/filter\(\(f\) => saved\.has\(f\) \|\| !\/\\\.\(js\|css\)\$\/\.test\(f\)\)/);
  });
});

describe('savedFiles', () => {
  const { savedFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs') as { savedFiles: (root: string, routes?: string[]) => { js: string[]; css: string[] } };
  const fake = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'saved-'));
    const client = path.join(root, '.svelte-kit/output/client/.vite');
    const gen = path.join(root, '.svelte-kit/generated/build/client-optimized');
    fs.mkdirSync(client, { recursive: true });
    fs.mkdirSync(gen, { recursive: true });
    fs.writeFileSync(path.join(client, 'manifest.json'), JSON.stringify({
      'app.js': { file: 'app.js', isEntry: true, dynamicImports: ['nodes/2.js', 'nodes/3.js'] },
      'nodes/0.js': { file: 'n0.js', isEntry: true }, 'nodes/1.js': { file: 'n1.js', isEntry: true },
      'nodes/2.js': { file: 'n2.js', isEntry: true, dynamicImports: ['_panel.js'] },
      'nodes/3.js': { file: 'n3.js', isEntry: true, css: ['n3.css'] },
      '_panel.js': { file: 'panel.js', css: ['panel.css'], imports: ['_deep.js'] }, '_deep.js': { file: 'deep.js' }
    }));
    fs.writeFileSync(path.join(gen, 'app.js'), 'export const dictionary = {\n\t\t"/": [2],\n\t\t"/other": [3]\n\t};\n');
    return root;
  };
  it('takes a page with what it loads later, never another page', () => {
    const root = fake();
    const f = savedFiles(root, ['/']);
    expect(f.js.sort()).toEqual(['app.js', 'deep.js', 'n0.js', 'n1.js', 'n2.js', 'panel.js']);
    expect(f.css).toEqual(['panel.css']);
    fs.rmSync(root, { recursive: true });
  });
  it('leaves out a named staff screen and what only it needs (L1117)', () => {
    const root = fake();
    const f = (savedFiles as (r: string, p: string[], never: string[]) => { js: string[]; css: string[] })(root, ['/'], ['_panel.js']);
    expect(f.js.sort()).toEqual(['app.js', 'n0.js', 'n1.js', 'n2.js']); expect(f.css).toEqual([]);
    fs.rmSync(root, { recursive: true });
  });
  it('stops on a page that is not in the build, or with no build', () => {
    const root = fake();
    expect(() => savedFiles(root, ['/gone'])).toThrow('no route /gone');
    expect(() => savedFiles(root + '-none', ['/'])).toThrow('no client build');
    fs.rmSync(root, { recursive: true });
  });
});
