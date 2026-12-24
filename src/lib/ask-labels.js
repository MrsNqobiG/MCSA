// Ask an expert (HP-20 to HP-23, PR-20, PR-21): the words both sides' pages share. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
// The kinds and the consent wording come from config/ask-expert.v0.json (the store's own file); nothing is decided here.
import cfg from '../../config/ask-expert.v0.json';

/** kind code -> the name a man reads ("gp" -> "GP") */
export const KIND_NAME = Object.fromEntries(Object.entries(cfg.types).map(([name, code]) => [code, name]));
export const MAX_LETTERS = cfg.maxLetters;
export const CONSENT = cfg.consent;
/** @param {string | Date} d */
export const when = (d) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
