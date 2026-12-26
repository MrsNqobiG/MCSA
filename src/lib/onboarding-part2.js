// §1 First visit, part 2 (Gemini batch 04, reviewed 19 Dec 2026): copy for N4, N99, N100, N101, ON-24, ON-25, N6, ON-26,
// the deterministic heavy-words check (the clinician-unsigned lexicon, no AI; it only offers help, never blocks or
// decides anything), and the handle format check used to show a handle passed in a link.
import cfg from '../../config/onboarding-part2.v0.json';
import { hasHeavyWordsInText } from './heavy-words.js';

export const ONBOARDING_P2 = cfg;

export { hasHeavyWordsInText };

/**
 * Validate a pseudonymous handle's format (3–24 letters, numbers, underscores).
 * @param {unknown} raw
 * @returns {{ ok: true, handle: string, heavyWords: boolean } | { ok: false, reason: 'empty' | 'too_short' | 'too_long' | 'invalid_chars' }}
 */
export function validateHandle(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) return { ok: false, reason: 'empty' };
  if (clean.length < 3) return { ok: false, reason: 'too_short' };
  if (clean.length > 24) return { ok: false, reason: 'too_long' };
  if (!/^[A-Za-z0-9_]+$/.test(clean)) return { ok: false, reason: 'invalid_chars' };
  return { ok: true, handle: clean, heavyWords: hasHeavyWordsInText(clean.replace(/_/g, ' ')) };
}
