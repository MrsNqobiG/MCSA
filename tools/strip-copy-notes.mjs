// G37: config/copy-overrides.v0.json keeps a provenance note beside every wording (who decided it, what is unreviewed).
// The notes stay in the repo and on the server; the browser build gets the wordings only, so no man downloads them.
const FILE = /[\\/]config[\\/]copy-overrides\.v0\.json$/;

/** @param {{ overrides: Record<string, { value: string }>, additions: Record<string, { value: string }> }} cfg */
export function wordingsOnly(cfg) {
  /** @param {Record<string, { value: string }>} group */
  const strip = (group) => Object.fromEntries(Object.entries(group).map(([k, v]) => [k, { value: v.value }]));
  return { overrides: strip(cfg.overrides), additions: strip(cfg.additions) };
}

// F24: the same for two more files the home page loads. Only these named notes to ourselves go; every value stays as it is.
const NOTED = /[\\/]config[\\/](gbv|notifications)\.v0\.json$/;
const NOTES = new Set(['status', '_note', 'operatorDecisions', 'descStatus', 'sensitiveNote', 'roomsNeverNamedNote', 'lockScreenLineNote']);
/** @param {string} code */
export const withoutNotes = (code) => JSON.stringify(JSON.parse(code, function (key, value) { return NOTES.has(key) && !Array.isArray(this) ? undefined : value; }));

export const stripCopyNotes = () => ({
  name: 'mcsa-strip-copy-notes',
  enforce: /** @type {const} */ ('pre'), // before Vite's own JSON step
  apply: /** @type {const} */ ('build'),
  /** @param {string} code @param {string} id @param {{ ssr?: boolean }} [options] */
  transform(code, id, options) {
    const file = id.split('?')[0];
    if (options?.ssr) return null;
    if (NOTED.test(file)) return { code: withoutNotes(code), map: null };
    if (!FILE.test(file)) return null;
    return { code: JSON.stringify(wordingsOnly(JSON.parse(code))), map: null };
  }
});
