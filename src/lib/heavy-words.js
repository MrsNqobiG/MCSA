// F165: on its own, so the help offer beside a reply box does not bring the sign-up rules to every phone.
import { categories } from '../../config/lexicon.v2.json';
import { presortWith } from './lexicon.js';

/**
 * Deterministic heavy-words check: the app's one pre-sort (src/lib/lexicon.js) over config/lexicon.v2.json (no AI),
 * so this can never disagree with the server's pre-sort.
 * Used only to offer the help link beside what he typed; it never blocks, sends or stores anything.
 * @param {unknown} text
 * @returns {boolean}
 */
export function hasHeavyWordsInText(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  return presortWith({ categories }, text).categories.length > 0;
}
