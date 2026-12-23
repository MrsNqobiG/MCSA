/**
 * G39: internal notes in these config files (who decided what, what is unsigned, why a number was chosen) are for people
 * and audits. The browser never reads them, so the client build leaves them out: every phone was downloading them.
 * Each path is named one by one; every other field reaches the browser unchanged. Client build only: the server, vitest
 * and the audits read the whole file. config/copy-overrides.v0.json has its own step (client-copy.mjs, L727).
 * Guard: tests/unit/client-notes.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

/** @type {Record<string, string[]>} */
export const NOTES = {
  'gbv.v0.json': ['status', 'operatorDecisions', 'reviewerBanner', 'demoThreads.status', 'room.descStatus', 'room.sensitiveNote', 'routingCard.status'],
  'avatar-presets.v0.json': ['_note', 'status'],
  'triage.v0.json': ['status', 'note', 'claimLeaseNote', 'checkinEscalatesNote'],
  'lexicon.v1.json': ['status', 'note'],
  'help-safety.v0.json': ['status'],
  'notifications.v0.json': ['_note', 'status', 'roomsNeverNamedNote', 'lockScreenLineNote'],
  'crisis-retry.v0.json': ['_note', 'status', 'lateTicketMaxAgeStatus']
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

/** @returns {import('vite').Plugin} */
export function clientNotes() {
  let root = process.cwd();
  return {
    name: 'mcsa-client-notes',
    enforce: 'pre',
    configResolved(c) { root = c.root; },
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
