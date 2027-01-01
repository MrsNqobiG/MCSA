import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

/**
 * L1090: the scripts of a man's first visit to Home carry no note written for people who build MCSA. Every config file is
 * read whole, and each text that stands under a note's name (NOTE below) is looked for in the built files; a hit names the
 * config file, the note and the script. So a page that starts importing a whole file, or a new note in a file, is caught here.
 * SHOWN are words a man reads or hears that only sound like notes: they must stay on his phone.
 */
/** A bare mark such as CLINICIAN-UNSIGNED (under 20 characters) is in many files and proves nothing, so it isn't looked for. */
const NOTE = /^_|note(s)?$|status$|^(source|meaning|decision|operatorDecisions|reviewerBanner|why|reason|pinnedResources)$/i;
const SHOWN: Record<string, RegExp> = {
  'help-safety.v0.json': /^(checkNotes\.(helplineUnchecked|emergencyUnchecked|audioUnchecked)|hp01\.noVoiceNote)$/, // under the numbers, on every page that has them
  'help-pages.v0.json': /^n23\.(lineNote|smsNote)$/, // on /help/write
  'i18n.v0.json': /^unreviewedFootnote$/, // on the language page
  'gbv.v0.json': /^routingCard\.note$/ // on the card above the composer
};

/** Every text under a note's name, with its path. */
function notes(o: unknown, at: string[] = [], inNote = false): [string, string][] {
  if (typeof o === 'string') return inNote ? [[at.join('.'), o]] : [];
  if (!o || typeof o !== 'object') return [];
  return Object.entries(o).flatMap(([k, v]) => notes(v, [...at, k], inNote || (!Array.isArray(o) && NOTE.test(k))));
}
/** Its longest plain stretch: the build may write quotes, dashes and brackets another way. */
const stretch = (s: string) => (s.match(/[A-Za-z0-9 ,.:;()/=-]+/g) ?? []).sort((a, b) => b.length - a.length)[0]?.trim() ?? '';

function found(files: Record<string, string>, configs: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const [name, json] of Object.entries(configs)) for (const [at, text] of notes(json)) {
    const s = stretch(text);
    if (s.length < 20 || SHOWN[name]?.test(at)) continue;
    for (const [f, js] of Object.entries(files)) if (js.includes(s)) out.push(`config/${name} "${at}" is in ${f}`);
  }
  return out;
}
const configs = Object.fromEntries(fs.readdirSync('config').filter((f) => f.endsWith('.json') && !f.includes('.superseded.')).map((f) => [f, JSON.parse(fs.readFileSync(path.join('config', f), 'utf8'))]));

describe('L1090: no builders\' note in the first visit', () => {
  it('finds a note wherever it stands, and leaves shown words alone', () => {
    const cfg = { 'gbv.v0.json': { room: { sub: { status: 'nobody has signed this “yet”, see the ledger' } }, routingCard: { note: 'these are words a man reads' }, list: ['an entry is never a note'] } };
    expect(found({ 'a.js': 'x="nobody has signed this \\u201cyet\\u201d, see the ledger";y="these are words a man reads";z="an entry is never a note"' }, cfg)).toEqual(['config/gbv.v0.json "room.sub.status" is in a.js']);
  });

  it('every SHOWN word is still a text in its file, so the list can\'t go stale', () => {
    for (const [name, re] of Object.entries(SHOWN)) expect(notes(configs[name]).filter(([at]) => re.test(at)).length, name).toBe({ 'help-safety.v0.json': 4, 'help-pages.v0.json': 2 }[name] ?? 1);
  });

  it('the built first visit to "/" has none (needs a build; CI builds first)', () => {
    const built = fs.existsSync(path.join('.svelte-kit', 'output', 'client', '.vite', 'manifest.json'));
    if (!built) { expect(process.env.GITHUB_ACTIONS, 'CI must have a build here').toBeFalsy(); return; }
    const { firstLoadFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs') as { firstLoadFiles: (root: string, route: string) => { js: string[] } };
    const files = Object.fromEntries(firstLoadFiles(process.cwd(), '/').js.map((f) => [path.basename(f), fs.readFileSync(f, 'utf8')]));
    expect(Object.keys(files).length).toBeGreaterThan(5);
    expect(found(files, configs)).toEqual([]);
  });

  it('no page of the built site has a status, source or underscore note either', () => {
    const dir = path.join('.svelte-kit', 'output', 'client', '_app', 'immutable');
    if (!fs.existsSync(dir)) { expect(process.env.GITHUB_ACTIONS, 'CI must have a build here').toBeFalsy(); return; }
    const js = (fs.readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.js'));
    expect(js.length).toBeGreaterThan(100);
    const all = found(Object.fromEntries(js.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')])), configs);
    // Words a man reads, whatever their key is called (found by the type checker with every note taken out):
    const read = /better-man-more\.v0\.json "manPowerTerms\.legalStatus"|onboarding\.v0\.json "on07\.youthStatus"/;
    expect(all.filter((l) => /["._](_\w+|status|source|copyStatus|operatorDecisions[^"]*)"|\w+Status"/.test(l) && !read.test(l))).toEqual([]);
    expect(all.filter((l) => read.test(l)).length, 'the two lines he reads are still there').toBe(2);
  });
});
