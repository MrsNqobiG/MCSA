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
  // G44, G45: the pages' own configs: unread notes, copy and plans, checked by name in the guard.
  // G53: `_refs` keeps the decision numbers and open marks that used to show in a page's own words
  'avatar-presets.v0.json': ['_note', 'status', '_tonesNote'],
  'help-safety.v0.json': ['status', 'checkNotes.status', 'n22.status', 'n23.status'],
  'ask-expert.v0.json': ['status', 'note', 'typesNote'],
  'ask-expert-screens.v0.json': ['status', 'source'],
  'booking-followups.v0.json': ['status', 'source', 'share._note'],
  'family-guidance.v0.json': ['status'],
  'man-power.v0.json': ['status'],
  'moderation.v0.json': ['status'],
  'striving.v0.json': ['status'],
  'walls.v0.json': ['_note'],
  'week-checkins.v0.json': ['status'],
  'avatar-flow.v0.json': ['status', 'on12.savedNote'],
  'better-man-core.v0.json': ['status', 'source'],
  'better-man-more.v0.json': ['status'],
  'better-man-tools.v0.json': ['status', 'source', '_refs', 'patterns._note'],
  'bookings-flow.v0.json': ['status', 'source'],
  'booking-change.v0.json': ['status', 'cancelFailed'],
  'linkups.v0.json': ['status'],
  'shoutout-copy.v0.json': ['status'],
  'win-copy.v0.json': ['status'],
  'crew-circles.v0.json': ['status'],
  'brotherhood-map.v0.json': ['status', 'roundToStatus', 'minProvinceCountStatus'],
  'crews-community.v0.json': ['status'],
  'firesides-challenges.v0.json': ['status', 'n7.approvedNotice', 'n7.declinedNotice', '_refs'],
  'firesides.v0.json': ['status', 'tiers', 'operatorDecisions', 'opening.accessibilityGate', 'dmMetLine', 'words.sources', 'consent.status'],
  'goals.v0.json': ['status', 'source', 'notBuilt', 'sensitiveStarters'],
  'grootman.v0.json': ['status', 'source', 'notBuilt', 'onCallCard', 'tasks._note', 'checkIn._note'],
  'i18n.v0.json': ['note', 'copyStatus', 'unreviewedMarkNote', 'unreviewedFootnote'],
  'journal.v0.json': ['status', 'source'],
  'majita-part2.v0.json': ['status', '_refs'],
  'majita.v0.json': ['status', '_refs'],
  'messages-safety.v0.json': ['status'],
  'notification-kinds.v0.json': ['status', 'withoutSwitch'],
  'notifications.v0.json': ['status', '_note', 'roomsNeverNamedNote', 'lockScreenLineNote'],
  'onboarding-part2.v0.json': ['status', '_refs'],
  'onboarding.v0.json': ['status', '_refs'],
  'partners.v0.json': ['status', 'source'],
  'plans.v0.json': ['status', 'source', 'cosign.brother.status'],
  'posts-rally-wins.v0.json': ['status', '_refs'],
  'profile-settings.v0.json': ['status', '_refs', 'n27._whatCounts'],
  'settings-account.v0.json': ['status', 'n41.dataNotSoldSource', 'n35.whatSource', '_refs'],
  'system-resilience.v0.json': ['status', 'source'],
  'tools.v0.json': ['status', 'source', 'copyStatus', 'afterwards.keptNoteStatus'],
  'brothers-fund.v0.json': ['status'],
  'man-power-terms.v0.json': ['_refs', 'status'],
  'rally-ask.v0.json': ['status'],
  'my-bookings.v0.json': ['status'],
  'booking-confirmed.v0.json': ['status'],
  'task-offer.v0.json': ['source', 'status'],
  'walkout.v0.json': ['status'],
  'post-edit.v0.json': ['status'],
  'rally-yes.v0.json': ['status'],
  'cant-get-in.v0.json': ['status'],
  'post-delete.v0.json': ['status'],
  'wall-words.v0.json': ['_refs', 'status'],
  'welcome-card.v0.json': ['status', 'limits.status'],
  'webinars.v0.json': ['_refs', 'status'],
  // L1201: which source it came from and who still has to sign: no page shows it, and every phone was saving it
  'safety-plan.v0.json': ['source', 'status'],
  // F487: found by comparing every saved word with what a page asks for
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
