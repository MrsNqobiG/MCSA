/**
 * L1126: before a page is opened, the app asks for that page's files all at once, from a list Home carries for every page.
 * Many names in it are files every page has already loaded: the app itself and the layout round every page. Asking for those
 * does nothing, so they are left out. Every other file, and every style file, is still asked for at once.
 * @returns {import('vite').Plugin}
 */
export function knownFiles() {
  /** @type {Set<string>} */
  const always = new Set();
  return {
    name: 'mcsa:known-files',
    apply: 'build',
    enforce: 'pre',
    config: () => ({ build: { modulePreload: { resolveDependencies: (/** @type {string} */ page, /** @type {string[]} */ deps) => deps.filter((f) => f === page || !always.has(f)) } } }),
    generateBundle(_, bundle) {
      always.clear();
      const isPage = /(^|\/)nodes\/\d+\.js$/;
      const todo = Object.values(bundle).filter((c) => c.type === 'chunk' && c.isEntry && (!isPage.test(c.facadeModuleId ?? '') || /(^|\/)nodes\/0\.js$/.test(c.facadeModuleId ?? ''))).map((c) => c.fileName);
      for (let f = todo.pop(); f; f = todo.pop()) {
        if (always.has(f)) continue;
        always.add(f);
        const c = bundle[f];
        if (c?.type === 'chunk') todo.push(...c.imports);
      }
    }
  };
}
