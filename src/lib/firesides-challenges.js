// Batch 05, part 2 (N7, MJ-04): the rules for a Fireside request (Δ138). Challenges are real since F9: src/lib/server/challenges.ts. Reviewed 19 Dec: the MJ-05 draft sorter was removed — on the phone it decided to hold or
// reroute a post, which the server's lexicon pre-sort and the human queue own (CLAUDE.md §2; Crisis team).
import cfg from '../../config/firesides-challenges.v0.json';
import i18nCfg from '../../config/i18n.v0.json';

export const FIRESIDES_CHALLENGES_CONFIG = cfg;

const VALID_LANGUAGES = new Set(i18nCfg.locales.map((l) => (l.id === 'EN' ? 'English' : l.id)));
const DIAGNOSIS_WORDS = cfg.n7.blockedDiagnosisWords.map((w) => w.toLowerCase());

/**
 * Validate a N7 "Start a Fireside" request at the boundary (Δ077, Δ138).
 * Enforces life-and-interest names only (no clinical/diagnosis words).
 * @param {{ name: unknown, purpose: unknown, language: unknown }} input
 * @returns {
 *   | { ok: true, name: string, purpose: string, language: string }
 *   | { ok: false, reason: 'name_invalid' | 'diagnosis_name' | 'purpose_invalid' | 'language_invalid' }
 * }
 */
export function validateFiresideRequest({ name, purpose, language }) {
  const cleanName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (cleanName.length < 3 || cleanName.length > 40 || !/^[A-Za-z0-9 '&-]+$/.test(cleanName)) {
    return { ok: false, reason: 'name_invalid' };
  }
  const lowName = cleanName.toLowerCase();
  if (DIAGNOSIS_WORDS.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lowName))) {
    return { ok: false, reason: 'diagnosis_name' };
  }

  const cleanPurpose = typeof purpose === 'string' ? purpose.trim() : '';
  if (cleanPurpose.length < 10 || cleanPurpose.length > 280) {
    return { ok: false, reason: 'purpose_invalid' };
  }

  const cleanLang = typeof language === 'string' ? language.trim() : '';
  if (!VALID_LANGUAGES.has(cleanLang)) {
    return { ok: false, reason: 'language_invalid' };
  }

  return { ok: true, name: cleanName, purpose: cleanPurpose, language: cleanLang };
}
