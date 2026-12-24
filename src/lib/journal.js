/**
 * journal.js — L430, Better Man → Journal (screen N119; handoff/docs/claude/MCSA_Better_Me_Journal_SMART_v1.md §4).
 * The pure parts: the fixed prompts, the quiet heavy-words check, the export text.
 *
 * The check is the SAME pre-sort as the composer's (lexicon.js, the ⟦CLINICIAN-UNSIGNED⟧ word list) and is used the same
 * way: it only chooses which card to show HIM. It runs on his phone, keeps nothing, sends nothing, flags nothing; the
 * result carries no category, so nothing about what matched can be stored or logged. No AI, no model (CLAUDE.md §2).
 */
import cfg from '../../config/journal.v0.json';
import lexicon from '../../config/lexicon.v1.json';
import { presortWith } from './lexicon.js';

export const PROMPTS = Object.freeze([...cfg.prompts]);
export const PRIVACY_NOTE = cfg.privacyNote;
export const CHECK_NOTE = cfg.checkNote; // "told plainly the first time" (spec §4), shown every time
export const BACKUP_LINE = cfg.backupNote;

/**
 * @param {string} text
 * @returns {{ card: null | { title: string, note: string, helpLabel: string, href: '/help' } }}
 */
export function journalCheck(text) {
  const hit = presortWith(/** @type {any} */ (lexicon), text);
  if (!hit.categories.length) return { card: null };
  const c = hit.categories.some((x) => x.startsWith('gbv_')) ? cfg.homeCard : cfg.heavyCard; // as the composer: the GBV card
  return { card: { title: c.title, note: c.note, helpLabel: c.helpLabel, href: '/help' } };
}

/** @typedef {{ id: number, at: number, prompt: string | null, text: string }} Entry */

/** @param {Entry[]} entries @returns {Entry[]} */
export const newestFirst = (entries) => [...entries].sort((a, b) => b.at - a.at || b.id - a.id);

/** YYYY-MM-DD HH:MM in his phone's own time zone @param {number} at */
export function when(at) {
  const d = new Date(at);
  const p = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** His journal as plain text for a file he keeps (export, spec §4 "his control"). @param {Entry[]} entries */
export function exportText(entries, now = Date.now()) {
  const head = `My journal (Men's Conference SA), exported ${when(now)}. ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}. Only you have this file.`;
  return [head, ...entries.map((e) => `\n--- ${when(e.at)}${e.prompt ? ` · ${e.prompt}` : ''}\n${e.text}`)].join('\n') + '\n';
}

/** F100 (BM-11 read-aloud): his entry in pieces the phone's voice can say, in his own words and order, nothing added.
 *  One piece per sentence or line: Android Chrome can cut one long utterance short. A very long sentence is cut at a
 *  space. Empty lines are dropped. */
/** @param {string} text @param {number} [max] @returns {string[]} */
export function spokenParts(text, max = 180) {
  const out = [];
  for (const line of String(text ?? '').split(/\n+/)) {
    for (const sentence of line.match(/[^.!?]+[.!?]*\s*/g) ?? []) {
      let rest = sentence.trim();
      while (rest.length > max) {
        const cut = rest.lastIndexOf(' ', max);
        const at = cut > 0 ? cut : max;
        out.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) out.push(rest);
    }
  }
  return out;
}
