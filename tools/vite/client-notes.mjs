/**
 * G39: internal notes in these config files (who decided what, what is unsigned, why a number was chosen) are for people
 * and audits. The browser never reads them, so the client build leaves them out: every phone was downloading them.
 * Each path is named one by one; every other field reaches the browser unchanged. Client build only: the server, vitest
 * and the audits read the whole file. client-copy.mjs has its own list (L727, F40): copy-overrides, triage, crisis-retry,
 * lexicon and gbv belong to it, and no file is on both lists.
 * Guard: tests/unit/client-notes.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

/** @type {Record<string, string[]>} */
export const NOTES = {
  'avatar-presets.v0.json': ['_note', 'status', 'tones'],
  'help-safety.v0.json': ['status', 'checkNotes.status'],
  'help-pages.v0.json': ['status', 'n23.status', 'n22.status'],
  'notifications.v0.json': ['_note', 'status', 'roomsNeverNamedNote', 'lockScreenLineNote'],
  // G53: `_refs` keeps the decision numbers and open marks that used to show in a page's own words
  'better-man-tools.v0.json': ['_refs'],
  'better-man-more.v0.json': ['_refs'],
  'crews-community.v0.json': ['_refs'],
  'firesides-challenges.v0.json': ['_refs'],
  'majita-part2.v0.json': ['_refs'],
  'majita.v0.json': ['_refs'],
  'onboarding-part2.v0.json': ['_refs'],
  'onboarding.v0.json': ['_refs'],
  'posts-rally-wins.v0.json': ['_refs'],
  'profile-settings.v0.json': ['_refs'],
  'settings-account.v0.json': ['_refs']
};

/** Throws when a named note is gone, so this list can never go stale unnoticed.
 * @param {string} file @param {Record<string, any>} json */
export function withoutNotes(file, json) {
  const out = structuredClone(json);
  for (const p of NOTES[file]) {
    const keys = p.split('.');
    const last = /** @type {string} */ (keys.pop());
    const at = keys.reduce((o, k) => o?.[k], out);
    if (!at || !(last in at)) throw new Error(`client-notes: ${file} has no "${p}"`);
    delete at[last];
  }
  return out;
}

/** G57: where each translated word came from and who checked it, in src/lib/generated/i18n.ts. The app reads only `value` and
 * `display` (an unchecked word already carries its mark there). Throws when there is nothing to leave out.
 * @param {string} code */
export function withoutWordTrail(code) {
  const out = code.replace(/^\s+"(?:source|suppliedBy|date|review)": .*,\n/gm, '');
  if (out === code) throw new Error('client-notes: src/lib/generated/i18n.ts has no word trail to leave out');
  return out;
}

/** @returns {import('vite').Plugin} */
export function clientNotes() {
  let root = process.cwd();
  return {
    name: 'mcsa-client-notes',
    enforce: 'pre',
    configResolved(c) { root = c.root; },
    transform(code, id) {
      // @ts-ignore this.environment exists on Vite 8 plugin contexts
      if (this.environment?.config?.consumer !== 'client' || path.resolve(id.split('?')[0]) !== path.resolve(root, 'src/lib/generated/i18n.ts')) return null;
      return { code: withoutWordTrail(code), map: null };
    },
    load(id) {
      // @ts-ignore this.environment exists on Vite 8 plugin contexts
      if (this.environment?.config?.consumer !== 'client') return null;
      const file = path.resolve(id.split('?')[0]);
      const name = path.basename(file);
      if (!(name in NOTES) || file !== path.resolve(root, 'config', name)) return null;
      return JSON.stringify(withoutNotes(name, JSON.parse(fs.readFileSync(file, 'utf8'))));
    }
  };
}
