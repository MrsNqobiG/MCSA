// G37: config/copy-overrides.v0.json keeps a provenance note beside every wording (who decided it, what is unreviewed).
// The notes stay in the repo and on the server; the browser build gets the wordings only, so no man downloads them.
const FILE = /[\\/]config[\\/]copy-overrides\.v0\.json$/;

/** @param {{ overrides: Record<string, { value: string }>, additions: Record<string, { value: string }> }} cfg */
export function wordingsOnly(cfg) {
  /** @param {Record<string, { value: string }>} group */
  const strip = (group) => Object.fromEntries(Object.entries(group).map(([k, v]) => [k, { value: v.value }]));
  return { overrides: strip(cfg.overrides), additions: strip(cfg.additions) };
}

// F24, F25: the same for more files the home page loads. Only these named notes to ourselves go; every value stays as it is.
const NOTED = /[\\/]config[\\/](gbv\.v0|notifications\.v0|triage\.v0|crisis-retry\.v0|lexicon\.v1)\.json$/;
const NOTES = new Set(['status', '_note', 'operatorDecisions', 'descStatus', 'sensitiveNote', 'roomsNeverNamedNote', 'lockScreenLineNote', 'claimLeaseNote', 'checkinEscalatesNote', 'lateTicketMaxAgeStatus', 'source', 'meaning']);
/** `note` at the top of a file is ours; deeper down it can be words he reads (gbv routingCard.note). @param {string} code */
export function withoutNotes(code) {
  const { note: _ours, ...cfg } = JSON.parse(code);
  return JSON.stringify(cfg, (key, value) => (NOTES.has(key) ? undefined : value));
}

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
