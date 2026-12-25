import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/** F215 — every form keeps his words when nothing gets through: no page uses the framework's own `enhance`, and no server-only page leaves the guard out. */
const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
describe('forms with no signal', () => {
  it('only $lib/enhance uses the framework’s own', () => {
    const direct = files('src').filter((f) => /\.(svelte|ts|js)$/.test(f) && /import \{[^}]*\benhance\b[^}]*\} from '\$app\/forms'/.test(fs.readFileSync(f, 'utf8')));
    expect(direct).toEqual([path.join('src', 'lib', 'enhance.ts')]);
  });
  // the Crisis builder's: help requests, the distress queue, sign-in, recovery. Asked for in docs/plan/needs-crisis.md
  const THEIRS = ['care/Body', 'expert/+page', 'expert/alerts/Body', 'expert/care/[id]/Body', 'mfa/+page', 'mfa/enrol/+page', 'recover/+page', 'review/+page', 'signin/+page'].map((p) => path.join('src', 'routes', p + '.svelte'));
  it('every other page with a form has one of the two guards', () => {
    const open = files('src').filter((f) => f.endsWith('.svelte')).filter((f) => { const s = fs.readFileSync(f, 'utf8'); return /method="POST"/.test(s) && !/<PlainForms \/>|use:enhance/.test(s); });
    expect(open.sort()).toEqual(THEIRS.sort());
  });
});
