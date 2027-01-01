import { describe, it, expect, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * bundle-budget, as decided by the operator on 20 Dec 2026 ("Measure first load"): the 300 KB gz budget covers what a
 * first visit downloads (shell + that route), every route is checked, and a lazy route's code pulled into the first load
 * fails. Built on a fake client build so each rule is shown to fail on its own.
 */
type Chunk = { file: string; isEntry?: boolean; name?: string; isDynamicEntry?: boolean; imports?: string[]; dynamicImports?: string[] };
const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

function build(manifest: Record<string, Chunk>, dictionary: string, sizes: Record<string, number> = {}, lateShared = '') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
  dirs.push(dir);
  const client = path.join(dir, 'client');
  fs.mkdirSync(path.join(client, '.vite'), { recursive: true });
  fs.writeFileSync(path.join(client, '.vite', 'manifest.json'), JSON.stringify(manifest));
  for (const c of Object.values(manifest)) {
    const p = path.join(client, c.file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    // random bytes do not compress, so a size in KB is (about) the gzip size in KB
    fs.writeFileSync(p, sizes[c.file] ? crypto.randomBytes(sizes[c.file] * 1024) : 'export{};');
  }
  const app = path.join(dir, 'app.js');
  fs.writeFileSync(app, `export const nodes = [];\nexport const dictionary = ${dictionary};\n\nexport const hooks = {};\n`);
  const late = path.join(dir, 'late-shared.js');
  if (lateShared) fs.writeFileSync(late, lateShared);
  const r = spawnSync(process.execPath, ['scripts/audit/bundle-budget.mjs'], { env: { ...process.env, BUNDLE_CLIENT_DIR: client, BUNDLE_APP_JS: app, ...(lateShared ? { BUNDLE_LATE_SHARED: late } : {}) }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const base = (): Record<string, Chunk> => ({
  'kit/entry.js': { file: 'entry/start.js', isEntry: true, imports: ['_rt.js'] },
  'gen/app.js': { file: 'entry/app.js', isEntry: true, imports: ['_rt.js'] },
  '_rt.js': { file: 'chunks/rt.js' },
  'gen/nodes/0.js': { file: 'nodes/0.js', isEntry: true, imports: ['_rt.js'] },
  'gen/nodes/1.js': { file: 'nodes/1.js', isEntry: true },
  'gen/nodes/2.js': { file: 'nodes/2.js', isEntry: true, imports: ['_rt.js'] },
  'gen/nodes/3.js': { file: 'nodes/3.js', isEntry: true, imports: ['_big.js'] },
  '_big.js': { file: 'chunks/big.js' }
});
const DICT = `{\n\t\t"/": [~2],\n\t\t"/heavy": [3]\n\t}`;

describe('bundle-budget measures the first load (operator, 20 Dec 2026)', () => {
  it('passes when every first load fits, however large the lazy routes are together', () => {
    const r = build(base(), DICT, { 'chunks/big.js': 200, 'chunks/rt.js': 60 });
    expect(r.out).toContain('bundle-budget OK');
    expect(r.out).toMatch(/information only/);
    expect(r.code).toBe(0);
  });

  it('fails when one route\'s first load is over 300 KB gz', () => {
    const r = build(base(), DICT, { 'chunks/big.js': 260, 'chunks/rt.js': 60 });
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/first load of \/heavy .* > 300 KB budget/);
  });

  it('fails when the shell statically pulls in a lazy route\'s page', () => {
    const m = base();
    m['gen/app.js'].imports = ['_rt.js', 'gen/nodes/3.js'];
    const r = build(m, DICT);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/lazy route code in the first load: node 3/);
  });

  it('fails when one route\'s page statically pulls in another route\'s page', () => {
    const m = base();
    m['gen/nodes/2.js'].imports = ['_rt.js', 'gen/nodes/3.js'];
    const r = build(m, DICT);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/first load of \/: another route's page \(node 3\)/);
  });

  it('a dynamic import stays lazy and is not counted', () => {
    const m = base();
    m['gen/app.js'].dynamicImports = ['gen/nodes/3.js'];
    const r = build(m, DICT, { 'chunks/big.js': 290 });
    expect(r.code).toBe(0);
  });

  it('the 300 figure is not raised and both crisis cards keep their absolute 50 KB, no-script limit', () => {
    const s = fs.readFileSync('scripts/audit/bundle-budget.mjs', 'utf8');
    expect(s).toMatch(/const BUDGET_KB = 300;/);
    expect(s).toContain("path.join('static', 'help-card.html')");
    expect(s).toMatch(/const CARD_MAX = 50 \* 1024;/);
  });
});

describe('a later screen needs no file that can fail inside it (L1700)', () => {
  const later = (): Record<string, Chunk> => ({ ...base(),
    '_icon.js': { file: 'chunks/icon.js', name: 'Icon' },
    '_empty.js': { file: 'chunks/empty.js', name: 'EmptyState', imports: ['_icon.js'] },
    'src/lib/screens/NotifsScreen.svelte': { file: 'chunks/notifs.js', name: 'NotifsScreen', isDynamicEntry: true, imports: ['_rt.js', '_icon.js', '_empty.js'] } });
  const js = (s: string) => `export const shared = () => ${s};\n`;
  const ICON = "import('./Icon.svelte')", EMPTY = "import('./EmptyState.svelte')";
  it.each([
    ['each is asked for first, in order', `${ICON}.then(() => ${EMPTY})`, 0, 'bundle-budget OK'],
    ['one is not asked for', ICON, 1, 'NotifsScreen.svelte shares EmptyState'],
    ['the order is wrong', `${EMPTY}.then(() => ${ICON})`, 1, 'EmptyState needs Icon'],
    ['two that need each other start together', `Promise.all([${ICON}, ${EMPTY}])`, 1, 'EmptyState needs Icon'],
    ['none is asked for', 'null', 1, 'shares EmptyState, Icon']
  ])('%s', (_, s, code, says) => {
    const r = build(later(), DICT, {}, js(s));
    expect(r.out).toContain(says);
    expect(r.code).toBe(code);
  });
});
