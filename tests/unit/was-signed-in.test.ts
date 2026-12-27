// F123: the read-only "was he signed in on this phone?" reads the same store, table and row that offline-queue.js writes.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { wasSignedIn } from '../../src/lib/was-signed-in.js';

const at = (f: string, n: string) => new RegExp(`^(?:export )?const ${n} = '([^']+)'`, 'm').exec(fs.readFileSync(f, 'utf8'))?.[1];
const names = (f: string) => ['DB', 'KEYS', 'HINT'].map((n) => at(f, n) ?? at('src/lib/private-wipe.js', 'QUEUE')); // the queue takes its store's name from there

describe('was-signed-in', () => {
  it('uses the same three names as the queue that writes the tag', () => {
    const mine = names('src/lib/was-signed-in.js');
    expect(mine.every(Boolean)).toBe(true);
    expect(mine).toEqual(names('src/lib/offline-queue.js'));
  });
  it('only reads: no put, add, delete or new store', () => {
    expect(fs.readFileSync('src/lib/was-signed-in.js', 'utf8')).not.toMatch(/\.put\(|\.add\(|\.delete\(|createObjectStore|readwrite/);
  });
  it('says no where there is no storage at all', async () => {
    expect(await wasSignedIn()).toBe(false);
  });
  it('F154: the shared signed-out state does not ask it: another man may be holding the phone', () => {
    const s = fs.readFileSync('src/lib/look/PageState.svelte', 'utf8');
    expect(s).not.toMatch(/was-signed-in|wasSignedIn/);
    expect(s).not.toContain('offline-queue');
  });
});
