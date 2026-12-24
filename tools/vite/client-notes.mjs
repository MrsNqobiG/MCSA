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
  'gbv.v0.json': ['status', 'operatorDecisions', 'reviewerBanner', 'demoThreads.status', 'room.descStatus', 'room.sensitiveNote', 'room.pinnedResources', 'routingCard.status'],
  'avatar-presets.v0.json': ['_note', 'status', '_tonesNote'],
  'triage.v0.json': ['status', 'note', 'claimLeaseNote', 'checkinEscalatesNote'],
  'lexicon.v1.json': ['status', 'note', 'categories.distress.source', 'categories.gbv_experiencing.source', 'categories.gbv_witness.source', 'categories.gbv_own_behaviour.source'],
  // G49: staff notes only. The retry times, the null cut-off and every word on the help pages still reach the browser.
  'crisis-retry.v0.json': ['_note', 'status', 'lateTicketMaxAgeStatus'],
  'help-safety.v0.json': ['status'],
  // G44: the pages' own configs. No page reads these fields (checked by name in the guard).
  // G45: and unread copy and plans in the same files.
  'ask-expert.v0.json': ['status', 'source'],
  'avatar-flow.v0.json': ['status', 'on12.savedNote'],
  'better-man-core.v0.json': ['status', 'source'],
  'better-man-more.v0.json': ['status'],
  'better-man-tools.v0.json': ['status', 'source'],
  'bookings-flow.v0.json': ['status', 'source'],
  'brotherhood-map.v0.json': ['status', 'roundToStatus', 'minProvinceCountStatus'],
  'crews-community.v0.json': ['status', 'mj17.queuedOffline', 'mj17.postedWall', 'mj17.postedCrew', 'n102.queuedNotice'],
  'firesides-challenges.v0.json': ['status', 'n7.approvedNotice', 'n7.declinedNotice'],
  'firesides.v0.json': ['status', 'tiers', 'operatorDecisions', 'opening.accessibilityGate', 'dmMetLine', 'words.sources'],
  'goals.v0.json': ['status', 'source', 'notBuilt', 'sensitiveStarters'],
  'grootman.v0.json': ['status', 'source', 'notBuilt', 'onCallCard'],
  'i18n.v0.json': ['note', 'copyStatus', 'unreviewedMarkNote', 'unreviewedFootnote'],
  'journal.v0.json': ['status', 'source'],
  'majita-part2.v0.json': ['status', 'mj06.appealedStatus'],
  'majita.v0.json': ['status'],
  'messages-safety.v0.json': ['status'],
  'notifications.v0.json': ['status', '_note', 'roomsNeverNamedNote', 'lockScreenLineNote'],
  'onboarding-part2.v0.json': ['status', 'n101.sharedToast', 'n101.offlineNote'],
  'onboarding.v0.json': ['status', 'n5.saslNote', 'n5.emptyDownloaded'],
  'partners.v0.json': ['status', 'source'],
  'plans.v0.json': ['status', 'source'],
  'posts-rally-wins.v0.json': ['status', 'mj12.savedToast', 'mj15.sentNotice'],
  'profile-settings.v0.json': ['status'],
  'settings-account.v0.json': ['status', 'n104', 'n41.dataNotSoldSource', 'n35.whatSource'],
  'system-resilience.v0.json': ['status', 'source'],
  'tools.v0.json': ['status', 'source', 'copyStatus', 'afterwards.keptNoteStatus', 'tools.1.stepsStatus']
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
