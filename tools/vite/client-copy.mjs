/**
 * L727 (SvelteKit 3 size trim): the browser gets only the words of config/copy-overrides.v0.json.
 *
 * Each entry there carries its wording (`value`) and its paper trail (`decision` for an override, `status` for an
 * addition), and the file carries a `note`. The app reads only `version` and each entry's `value`; the paper trail is
 * for people and audits. It was 3.2 kB gzipped of every phone's download (L727 measurement), and SvelteKit 3 plus the
 * Crisis lane put the client 1.6 kB over the approved 250 kB budget.
 *
 * Client build only: the server, vitest and every audit still read the whole file, so nothing that checks a decision
 * or a status loses it. The config file itself is not changed. Guard: tests/unit/client-copy.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

export const COPY_FILE = path.join('config', 'copy-overrides.v0.json');

/** F40: notes for people in four more files the phone downloads. Named one by one: nothing else is ever left out. */
export const NOTES = {
  'triage.v0.json': ['note', 'claimLeaseNote', 'checkinEscalatesNote'],
  'crisis-retry.v0.json': ['_note', 'status', 'laterTries', 'samePressStatus', 'stillThatPressStatus', 'secondPressStatus', 'pressesKeptStatus', 'sameCheckinStatus', 'statusAtStatus', 'earlyTapStatus', 'sayLateStatus', 'keepWaitNote', 'lateTicketMaxAgeStatus'],
  // L1090: where each word list came from and what it is for; its words stay
  'lexicon.v2.json': ['note', 'categories.distress.source',
    'categories.gbv_experiencing.source', 'categories.gbv_experiencing.meaning',
    'categories.gbv_witness.source', 'categories.gbv_witness.meaning',
    'categories.gbv_own_behaviour.source', 'categories.gbv_own_behaviour.meaning'],
  'gbv.v0.json': ['status', 'room.descStatus', 'room.sensitiveNote', 'room.pinnedResources', 'routingCard.status', 'helpFirstCard.status', 'demoThreads.status',
    'operatorDecisions.Q3_ownBehaviourInterim', 'operatorDecisions.Q4_roomName', 'operatorDecisions.stickers']
};
/** @param {string} name @param {Record<string, any>} json */
export function withoutNotes(name, json) {
  const out = structuredClone(json);
  for (const k of NOTES[/** @type {keyof typeof NOTES} */ (name)] ?? []) {
    const keys = k.split('.');
    const last = /** @type {string} */ (keys.pop());
    const at = keys.reduce((o, key) => o?.[key], out);
    if (typeof at?.[last] !== 'string') throw new Error(`client-copy: "${k}" is not a note in config/${name}`);
    delete at[last];
  }
  return out;
}

/** Words only: version, and { value } for each override and addition. Throws on a shape it does not know, so a new
 *  field the app might read is never dropped silently.
 * @param {Record<string, any>} json */
export function wordsOnly(json) {
  const known = new Set(['version', 'note', 'overrides', 'additions']);
  for (const k of Object.keys(json)) if (!known.has(k)) throw new Error(`client-copy: unknown top-level key "${k}" in ${COPY_FILE}`);
  /** @param {Record<string, any>} section @param {string} trail */
  const strip = (section, trail) =>
    Object.fromEntries(
      Object.entries(section ?? {}).map(([id, entry]) => {
        for (const k of Object.keys(entry)) if (k !== 'value' && k !== trail) throw new Error(`client-copy: unknown key "${k}" on ${id} in ${COPY_FILE}`);
        if (typeof entry.value !== 'string') throw new Error(`client-copy: ${id} has no string value in ${COPY_FILE}`);
        return [id, { value: entry.value }];
      })
    );
  return { version: json.version, overrides: strip(json.overrides, 'decision'), additions: strip(json.additions, 'status') };
}

/** @returns {import('vite').Plugin} */
export function clientCopy() {
  let root = process.cwd();
  return {
    name: 'mcsa-client-copy',
    enforce: 'pre',
    configResolved(c) { root = c.root; },
    load(id, options) {
      // Vite 8 names the build by its environment; `options.ssr` is the older flag. Anything but the browser keeps
      // the whole file: the server, vitest and the audits.
      // @ts-ignore this.environment exists on Vite 8 plugin contexts
      const consumer = this.environment?.config?.consumer;
      if (consumer ? consumer !== 'client' : options?.ssr !== false) return null;
      const file = id.split('?')[0];
      const name = path.basename(file);
      if (name in NOTES && path.resolve(file) === path.resolve(root, 'config', name)) return JSON.stringify(withoutNotes(name, JSON.parse(fs.readFileSync(file, 'utf8'))));
      if (path.resolve(file) !== path.resolve(root, COPY_FILE)) return null;
      // JSON text, not a module: Vite's own JSON step turns it into the module after this
      return JSON.stringify(wordsOnly(JSON.parse(fs.readFileSync(file, 'utf8'))));
    }
  };
}
