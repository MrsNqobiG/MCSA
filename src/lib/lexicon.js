/**
 * lexicon.js — the ONE pre-sort function, shared by the server, the composer card and
 * the seed script so they can never disagree. Pure: config in, categories out.
 *
 * It pre-sorts ONLY. It never blocks a post, never decides safety, never contacts
 * anyone. No model, no classifier — plain lower-case substring matching against a
 * versioned, ⟦CLINICIAN-UNSIGNED⟧ word list (CLAUDE.md §2).
 *
 * @param {{categories: Record<string, {en: string[], legalOpen?: boolean}>}} config
 * @param {string} text
 * @returns {{ categories: string[], legalOpen: boolean }}
 */
export function presortWith(config, text) {
  const lower = plain(text);
  const categories = [];
  let legalOpen = false;
  for (const [name, cat] of Object.entries(config.categories)) {
    if (!Array.isArray(cat.en)) continue;
    if (cat.en.some((term) => holds(lower, term))) {
      categories.push(name);
      if (cat.legalOpen) legalOpen = true;
    }
  }
  return { categories, legalOpen };
}

/** @param {unknown} s */
const plain = (s) => String(s ?? '').toLowerCase().replace(/[’`]/g, "'");
/** @param {string} lower @param {string} term */
const holds = (lower, term) => lower.includes(plain(term));

/**
 * F166: the terms themselves, for the composer's Not now on his own phone. Never stored, logged or sent, so it is not part of presortWith.
 * @param {{categories: Record<string, {en: string[]}>}} config
 * @param {string} text
 * @returns {string[]}
 */
export function termsIn(config, text) {
  const lower = plain(text);
  return Object.values(config.categories).flatMap((cat) => (Array.isArray(cat.en) ? cat.en.filter((term) => holds(lower, term)) : []));
}
