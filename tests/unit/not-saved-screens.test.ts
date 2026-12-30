import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

/** F345: a man's phone does not save the staff screens that sit inside Home, and a wrong name on that list stops the build. */
const { savedFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs') as { savedFiles: (root: string, routes?: string[]) => { js: string[]; css: string[] } };
const cfg = JSON.parse(fs.readFileSync('config/saved-pages.v0.json', 'utf8')) as { notSaved: string[] };
const build = (notSaved: string[]) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'not-saved-')), put = (f: string, s: string) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); };
  put('.svelte-kit/output/client/.vite/manifest.json', JSON.stringify({
    'app.js': { file: 'app.js', isEntry: true, dynamicImports: ['nodes/2.js'] }, 'nodes/0.js': { file: 'n0.js', isEntry: true }, 'nodes/1.js': { file: 'n1.js', isEntry: true },
    'nodes/2.js': { file: 'n2.js', isEntry: true, dynamicImports: ['staff.svelte', 'his.svelte'] }, 'staff.svelte': { file: 'staff.js', imports: ['_only.js', '_both.js'] }, 'his.svelte': { file: 'his.js', imports: ['_both.js'] }, '_only.js': { file: 'only.js' }, '_both.js': { file: 'both.js' }
  }));
  put('.svelte-kit/generated/build/client-optimized/app.js', 'export const dictionary = {\n\t\t"/": [2]\n\t};\n'); put('config/saved-pages.v0.json', JSON.stringify({ routes: ['/'], notSaved }));
  try { return savedFiles(root).js.sort(); } finally { fs.rmSync(root, { recursive: true }); }
};
describe('staff screens inside Home', () => {
  it('are left out, with what only they need; what his own screens share stays', () => { expect(build(['staff.svelte'])).toEqual(['app.js', 'both.js', 'his.js', 'n0.js', 'n1.js', 'n2.js']); expect(build([])).toContain('staff.js'); });
  it('a name that is not in the build stops it', () => { expect(() => build(['gone.svelte'])).toThrow('gone.svelte is on the notSaved list'); });
  it('only staff screens, and two that open from a list MCSA just answered (F502), are on the list, and each is one the app fetches later', () => {
    const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8'); expect(cfg.notSaved.map((f) => path.basename(f, 'Screen.svelte')).sort()).toEqual(['Book', 'Escalation', 'ExpertDash', 'ExpertProfile', 'Health', 'ModQueue', 'ProOnboard', 'ProStatus', 'ProVerify', 'Session']);
    for (const f of cfg.notSaved) expect(phone).toContain(`import('../screens/${path.basename(f)}')`);
  });
});
