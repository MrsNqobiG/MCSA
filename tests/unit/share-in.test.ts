import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { SHARE_IN_MAX, SHARE_IN_MS, SHARE_IN_URL, sharedWords, shareShelf } from '../../src/lib/share-in.js';

/** F145 (BM-42) — words shared into the journal from another app. */
describe('words shared into the journal', () => {
  it('a title, a text and a link become one text, with nothing twice', () => {
    expect(sharedWords(['A page', 'Read this', 'https://example.org/x'])).toBe('A page\nRead this\nhttps://example.org/x');
    expect(sharedWords(['', 'Read this https://example.org/x', 'https://example.org/x'])).toBe('Read this https://example.org/x');
    expect(sharedWords([null, ' one\r\ntwo ', undefined])).toBe('one\ntwo');
    expect(sharedWords([null, '  '])).toBe('');
  });
  it('a very long text is cut, and shown as cut, never through the middle of a letter', () => {
    const cut = sharedWords(['😀'.repeat(SHARE_IN_MAX)]);
    expect(cut.length).toBeLessThanOrEqual(SHARE_IN_MAX);
    expect(cut.endsWith('😀…')).toBe(true);
    expect(cut.isWellFormed()).toBe(true);
    const odd = sharedWords(['a' + '😀'.repeat(SHARE_IN_MAX)]);
    expect(odd.isWellFormed()).toBe(true);
  });
  it('they are given once, not after five minutes, and a new share replaces the old one', () => {
    let t = 0;
    const s = shareShelf(() => t);
    expect(s.take()).toBeNull();
    s.put('one'); s.put('two');
    expect(s.take()).toBe('two');
    expect(s.take()).toBeNull();
    s.put('three'); t = SHARE_IN_MS;
    expect(s.take()).toBeNull();
    s.put('four'); s.put('');
    expect(s.take()).toBeNull();
  });
  it('the phone is told to POST them, so they are never in an address', () => {
    const m = JSON.parse(fs.readFileSync('static/manifest.webmanifest', 'utf8')).share_target;
    expect(m).toMatchObject({ action: SHARE_IN_URL, method: 'POST', enctype: 'multipart/form-data' });
    expect(m.params.files).toBeUndefined(); // no pictures
  });
});
