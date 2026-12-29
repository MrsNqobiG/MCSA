import { describe, it, expect } from 'vitest';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** F422: a page nothing links to is a page no man can reach, however well it works. Each exception says why. */
const NO_DOOR: Record<string, string> = {
  '/directory/[id]': 'no entry is published until a person has checked it by phone',
  '/recover/cant-get-in': 'waits for a link on /recover (needs-crisis.md)',
  '/welcome/access': 'the front page opens /access, the same settings; the joining step belongs to the sign-up pages',
  '/welcome/no-signal': 'the worker shows the help card at that moment (needs-crisis.md)',
  '/system/maintenance': 'nothing detects the condition yet (N84)',
  '/system/update-available': 'the update line on the page does this job',
  '/showcase/kit': 'for the builders'
};
const files = execSync('git ls-files src config static', { encoding: 'utf8' }).split('\n').filter((f) => /\.(svelte|ts|js|json|webmanifest)$/.test(f)
  && !/screens-612|saved-pages|staff-doors|gemini-batches|server\/bans|service-worker|offline-ready/.test(f) && fs.existsSync(f)); // lists of pages, not doors
const text = new Map(files.map((f) => [f, fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '')]));

describe('every page has a door', () => {
  it('is linked from somewhere other than itself, or is on the list with a reason', () => {
    const orphans = files.filter((f) => /^src\/routes\/.+\/\+page\.svelte$/.test(f)).filter((f) => {
      const segs = path.dirname(f).slice('src/routes/'.length).split('/');
      const p = new RegExp('(?<![\\w.$-])/' + segs.map((s) => (s.startsWith('[') ? '[^\\s"\'`?#/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('/') + '(?=["\'`?#\\\\ {]|\\$\\{|$)', 'm');
      return ![...text].some(([g, t]) => path.dirname(g) !== path.dirname(f) && p.test(t));
    }).map((f) => '/' + path.dirname(f).slice('src/routes/'.length));
    expect(orphans.sort()).toEqual(Object.keys(NO_DOOR).sort());
  });
});
