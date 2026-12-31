/**
 * F390, from build/admin-screens: beside each address, Home's list named every script that page would need, so the browser could ask for them early:
 * about 4 kB on a first visit, for pages he may never open. It names the style files only (a page can't be drawn without them). The scripts still
 * come: the page's own file asks for them, all at once. That is one more trip to the server, once, for a page that is not on his phone yet.
 * @param {string} _file @param {string[]} deps @param {{ hostId: string }} at */
export const earlyFiles = (_file, deps, { hostId }) => (/[\\/]entry[\\/]app\.[^\\/]+\.js$/.test(hostId) ? deps.filter((d) => d.endsWith('.css')) : deps);

/** @returns {import('vite').Plugin} */
export const earlyFilesPlugin = () => ({ name: 'mcsa-early-files', apply: 'build', config: () => ({ build: { modulePreload: { resolveDependencies: earlyFiles } } }) });
