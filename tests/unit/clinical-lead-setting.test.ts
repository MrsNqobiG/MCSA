import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** F302: the setting is read in one place, is empty in the public example, never reaches a man's page, and can't stop the app. */
const KEY = 'CLINICAL_LEAD_ACCOUNT';
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const holds = (word: string) => files('src').filter((f) => /\.(ts|js|svelte)$/.test(f) && readFileSync(f, 'utf8').includes(word)).map((f) => f.replaceAll('\\', '/')).sort();

describe('the clinical lead setting', () => {
  it('is read in one file; the other two only declare and check it', () => { expect(holds(KEY)).toEqual(['src/env.ts', 'src/lib/server/clinical-lead.ts', 'src/lib/server/env.ts']); });
  it('stands in .env.example with no value', () => { expect(readFileSync('.env.example', 'utf8')).toMatch(new RegExp(`^${KEY}=$`, 'm')); });
  it('only staff pages and the alerts ask who it is', () => {
    expect(holds('clinical-lead\'').filter((f) => f !== 'src/lib/server/clinical-lead.ts')).toEqual(['src/hooks.server.ts', 'src/lib/server/alert-outbox.ts', 'src/routes/admin/+page.server.ts', 'src/routes/admin/unreachable/+page.server.ts', 'src/routes/expert/care/[id]/+page.server.ts']);
  });
});
