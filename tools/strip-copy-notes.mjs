// G37: config/copy-overrides.v0.json keeps a provenance note beside every wording (who decided it, what is unreviewed).
// The notes stay in the repo and on the server; the browser build gets the wordings only, so no man downloads them.
const FILE = /[\\/]config[\\/]copy-overrides\.v0\.json$/;

/** @param {{ overrides: Record<string, { value: string }>, additions: Record<string, { value: string }> }} cfg */
export function wordingsOnly(cfg) {
  /** @param {Record<string, { value: string }>} group */
  const strip = (group) => Object.fromEntries(Object.entries(group).map(([k, v]) => [k, { value: v.value }]));
  return { overrides: strip(cfg.overrides), additions: strip(cfg.additions) };
}

export const stripCopyNotes = () => ({
  name: 'mcsa-strip-copy-notes',
  enforce: /** @type {const} */ ('pre'), // before Vite's own JSON step
  apply: /** @type {const} */ ('build'),
  /** @param {string} code @param {string} id @param {{ ssr?: boolean }} [options] */
  transform(code, id, options) {
    if (options?.ssr || !FILE.test(id.split('?')[0])) return null;
    return { code: JSON.stringify(wordingsOnly(JSON.parse(code))), map: null };
  }
});
