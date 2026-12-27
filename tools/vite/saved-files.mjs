// Operator, 23 Dec 2026 ("Save only those pages"): tells the service worker which scripts and styles to save on the phone.
// The worker is built after the pages, so the finished build is read here; a missing build or page stops the build,
// never a worker that quietly saves nothing.
import { createRequire } from 'node:module';
import path from 'node:path';

const { savedFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs');
const ID = 'virtual:saved-files';

/** @returns {import('vite').Plugin} */
export function savedFilesPlugin() {
  let root = process.cwd();
  let building = false;
  return {
    name: 'mcsa-saved-files',
    configResolved(config) { root = config.root; building = config.command === 'build'; },
    resolveId(id) { return id === ID ? '\0' + ID : undefined; },
    load(id) {
      if (id !== '\0' + ID) return;
      if (!building) return 'export default []; export const first = []; export const write = [];'; // the dev server has no built files; its worker must still keep the help card
      const f = savedFiles(path.resolve(root));
      if (!f.js.length || !f.css.length) throw new Error('saved-pages: nothing to save');
      // G63: Home with everything it loads later too. On a first visit these are saved first, right after the help card; the
      // worker opens the app with no signal only once they are all there, so never half a page.
      const home = savedFiles(path.resolve(root), ['/']);
      const first = [...home.js, ...home.css];
      if (first.length < 5) throw new Error('saved-pages: Home has no files of its own');
      // L1125: then the page for writing instead of calling (N23). It is on the help path, so it goes before every other page.
      const w = savedFiles(path.resolve(root), ['/help/write']);
      return `export default ${JSON.stringify([...f.js, ...f.css])}; export const first = ${JSON.stringify(first)}; export const write = ${JSON.stringify([...w.js, ...w.css].filter((x) => !first.includes(x)))};`;
    }
  };
}
