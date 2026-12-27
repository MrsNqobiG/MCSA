import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { shortNames } from '../../tools/vite/short-names.mjs';

/** L1122: what keeps Home small. */
describe('what a first visit does not download', () => {
  it('nothing Home loads brings the search with it', () => {
    for (const f of ['src/lib/mockup-runtime/wire.js', 'src/lib/MockupApp.svelte', 'src/lib/mockup/Phone.svelte', 'src/lib/mockup-runtime/hidden-rooms.js']) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/from '[^']*search(-view)?\.js'/);
  });
  it('built files get short names, whichever way the name is given, and keep the part that changes with their contents', () => {
    const output = { entryFileNames: 'a/[name].[hash].js', chunkFileNames: (c: { name: string }) => (c.name === 'fixed' ? 'fixed.js' : 'c/[hash].js'), assetFileNames: 'x/[name].[hash][extname]' };
    (shortNames().configResolved as unknown as (c: object) => void)({ environments: { client: { build: { rolldownOptions: { output } } } } });
    expect([output.entryFileNames, output.chunkFileNames({ name: 'x' }), output.chunkFileNames({ name: 'fixed' }), output.assetFileNames]).toEqual(['a/[name].[hash:7].js', 'c/[hash:7].js', 'fixed.js', 'x/[name].[hash:6][extname]']);
  });
});
