// L608: the server's sticker categories are the design's own seven, in its order (logic.js `stickerCats`), so a label sent
// from the phone always matches what the server accepts.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { STICKER_CATEGORIES } from '../../src/lib/server/stickers';
import { STICKER_WORDS } from '../../src/lib/sticker-words.js';

describe('sticker categories', () => {
  it('match the design', () => {
    const src = readFileSync('src/lib/mockup/logic.js', 'utf8');
    const m = /const stickerCats = (\[[^\]]+\]);/.exec(src);
    expect(m).not.toBeNull();
    expect(JSON.parse(m![1].replace(/'/g, '"').replace(/\u2019/g, '’'))).toEqual([...STICKER_CATEGORIES]);
  });
  it('are the same seven in a conversation (A6, L1133)', () => expect(STICKER_WORDS).toEqual([...STICKER_CATEGORIES]));
});
