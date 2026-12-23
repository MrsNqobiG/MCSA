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
      if (!building) return 'export default [];'; // the dev server has no built files; its worker must still keep the help card
      const f = savedFiles(path.resolve(root));
      if (!f.js.length || !f.css.length) throw new Error('saved-pages: nothing to save');
      return `export default ${JSON.stringify([...f.js, ...f.css])};`;
    }
  };
}
