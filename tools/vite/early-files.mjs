import fs from 'node:fs';

/**
 * F390, from build/admin-screens: beside each address, Home's list named every script that page would need, so the browser could ask for them early:
 * about 4 kB on a first visit, for pages he may never open. It names the style files only (a page can't be drawn without them). The scripts still
 * come: the page's own file asks for them, and those ask for theirs. On a page that is not on his phone yet that is one to three more trips to the server.
 *
 * So the few pages men open early keep their scripts on the list, and come in one trip. In order: if the first visit has to shrink, the last goes first.
 */
export const OPENED_EARLY = Object.freeze([
  '/directory', // it leads to help: the least wait of all
  '/better-man', // one of the first places he goes from Home
  '/crews', // the same, and it had the most trips
  '/wins'
]);

/** Which page a built file is (nodes/84.xyz.js → /directory), from the list SvelteKit writes for this build. null: a layout, or no page of ours. @param {string} file */
export const pageOf = (file) => {
  const n = /(?:^|[\\/])nodes[\\/](\d+)\.[^\\/]+\.js$/.exec(file)?.[1];
  if (!n) return null;
  const from = fs.readFileSync(new URL(`../../.svelte-kit/generated/build/client-optimized/nodes/${n}.js`, import.meta.url), 'utf8');
  return /src\/routes(\/[^"]*)\/\+page\.svelte"/.exec(from)?.[1] ?? null;
};

/** @param {string} file @param {string[]} deps @param {{ hostId: string }} at @param {(file: string) => string | null} [page] */
export const earlyFiles = (file, deps, { hostId }, page = pageOf) => {
  if (!/[\\/]entry[\\/]app\.[^\\/]+\.js$/.test(hostId)) return deps;
  return OPENED_EARLY.includes(page(file) ?? '') ? deps : deps.filter((d) => d.endsWith('.css'));
};

/** @returns {import('vite').Plugin} */
export const earlyFilesPlugin = () => ({ name: 'mcsa-early-files', apply: 'build', config: () => ({ build: { modulePreload: { resolveDependencies: (file, deps, at) => earlyFiles(file, deps, at) } } }) });
