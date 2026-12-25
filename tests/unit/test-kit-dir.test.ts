import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { testKitDir } from '../../tools/vite/test-kit-dir.mjs';

/** L752: two test runs in one folder, on two databases, must not read each other's database address. */
const on = (db: string) => ({ VITEST: 'true', PG_URL_OWNER: `postgres://owner:a-pass@localhost/${db}`, PG_URL_AUDIT: `postgres://audit:b-pass@localhost/${db}` });

describe("each test database has its own copy of SvelteKit's generated files", () => {
  it('another database, or none, is another folder; the same database is the same folder', () => {
    expect(new Set([on('one'), on('two'), { VITEST: 'true' }].map(testKitDir)).size).toBe(3);
    expect(testKitDir(on('one'))).toBe(testKitDir({ ...on('one'), OTHER: 'x' }));
    expect(testKitDir({ ...on('one'), PG_URL_AUDIT: on('two').PG_URL_AUDIT })).not.toBe(testKitDir(on('one')));
  });
  it('the folder name gives nothing away, and is inside .svelte-kit, which git ignores', () => { expect(testKitDir(on('one'))).toMatch(/^\.svelte-kit\/tests-[0-9a-f]{12}$/); });
  it('dev, build and type check keep the usual folder', () => { expect(testKitDir({ ...on('one'), VITEST: undefined })).toBe('.svelte-kit'); });
  it('this very run reads its environment from its own folder', () => {
    const file = `${testKitDir(process.env)}/generated/dev/env/config.js`;
    expect(fs.existsSync(file), `${file}: vite.config.ts must pass testKitDir to sveltekit()`).toBe(true);
    if (process.env.PG_URL_OWNER) expect(fs.readFileSync(file, 'utf8')).toContain(new URL(process.env.PG_URL_OWNER).pathname);
  });
});
