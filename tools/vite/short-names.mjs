/**
 * L1122: shorter names for the built files. Home carries the name of every page's files, so a page can fetch them all at once
 * when he taps: over 600 names, and the random part of each does not compress. Six letters for a style file and seven for a script (the least
 * the bundler accepts) instead of eight are still over 68 thousand million possibilities, for a few hundred files. The names
 * still change whenever a file's contents change.
 * @returns {import('vite').Plugin}
 */
export function shortNames() {
  const short = (/** @type {unknown} */ s, /** @type {number} */ n) => (typeof s === 'string' ? s.replaceAll('[hash]', `[hash:${n}]`) : s);
  return {
    name: 'mcsa:short-names',
    apply: 'build',
    configResolved(config) {
      for (const env of [config, ...Object.values(config.environments ?? {})]) {
        const outs = /** @type {any} */ (env.build?.rolldownOptions?.output);
        for (const out of [outs].flat().filter(Boolean))
          for (const k of ['entryFileNames', 'chunkFileNames', 'assetFileNames']) {
            const was = out[k], n = k === 'assetFileNames' ? 6 : 7;
            out[k] = typeof was === 'function' ? (/** @type {any[]} */ ...a) => short(was(...a), n) : short(was, n);
          }
      }
    }
  };
}
