// F124 (X-02): the store for unfinished words is wiped at log-out with the rest, and a box name can never be free text.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { PRIVATE_DBS } from '../../src/lib/private-wipe.js';
import { loadBox, keepBox } from '../../src/lib/box-drafts.js';

describe('box-drafts', () => {
  it('its store is on the list Log out and Delete my data wipe', () => {
    expect(PRIVATE_DBS).toContain('mcsa-drafts');
  });
  it('refuses a box name that is not a plain name', async () => {
    await expect(loadBox('', true)).rejects.toThrow('bad box name');
    await expect(loadBox('reply:a b', true)).rejects.toThrow('bad box name');
    await expect(keepBox('../x', 'words', true)).rejects.toThrow('bad box name');
  });
  it('never sends anything: no fetch and no address in the file', () => {
    expect(fs.readFileSync('src/lib/box-drafts.js', 'utf8')).not.toMatch(/fetch\(|\/api\//);
  });
  it('a question to a professional is NOT kept: it is health information, and the phone keeps none beyond the queue', () => {
    expect(fs.readFileSync('src/routes/ask-expert/+page.svelte', 'utf8')).not.toMatch(/KeptWords|box-drafts/);
  });
  it('F128: profile picks that got no answer are kept in the same wiped store, and only then', () => {
    const src = fs.readFileSync('src/lib/components/ProfileDetails.svelte', 'utf8');
    expect(src).toMatch(/r\.reason === 'offline' && \(await keep\(sent\)\) === 'kept'/); // never on a refusal from the server
    expect(src).toMatch(/if \(r\.ok\) \{[^}]*keep\(null\)/); // saved: forgotten
  });
  it('each page tells it when the server has his words, so they are not offered again', () => {
    for (const f of ['src/routes/wins/new/+page.svelte', 'src/routes/shoutouts/new/+page.svelte', 'src/routes/posts/[id]/+page.svelte', 'src/routes/posts/report/+page.svelte']) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, f).toContain('<KeptWords');
      expect(s, f).toContain('keeper?.sent()');
    }
  });
});
