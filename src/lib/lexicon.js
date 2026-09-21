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
  const lower = String(text ?? '').toLowerCase().replace(/[’`]/g, "'");
  const categories = [];
  let legalOpen = false;
  for (const [name, cat] of Object.entries(config.categories)) {
    if (!Array.isArray(cat.en)) continue;
    if (cat.en.some((term) => lower.includes(term.toLowerCase().replace(/[’`]/g, "'")))) {
      categories.push(name);
      if (cat.legalOpen) legalOpen = true;
    }
  }
  return { categories, legalOpen };
}
