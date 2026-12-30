// F108 (HP-30): the card under words a man chose to share. Only a fixed mark is kept; the link is made here.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CARD, cardLink, knownCard } from '../../src/lib/share-card.js';

describe('F108 share card: a fixed mark, never an address', () => {
  it('help goes to Help; a tool goes to its own page; a breathing tool to its player', () => {
    expect(cardLink('help')).toEqual({ href: '/help', label: 'Help is here', help: true });
    expect(cardLink('tool:grounding')).toMatchObject({ href: '/better-man/tools/grounding', help: false });
    expect(cardLink('tool:box-breathing')?.href.startsWith('/')).toBe(true);
  });
  it('anything else gives no link at all', () => {
    for (const bad of [null, undefined, '', 'Help', 'tool:', 'tool:not-a-tool', 'tool:../help', 'https://example.org', 'javascript:alert(1)', '/help', 'tel:1', 7, {}]) {
      expect(cardLink(bad), String(bad)).toBeNull();
      expect(knownCard(bad), String(bad)).toBe(false);
    }
    expect(CARD.test('tool:' + 'a'.repeat(41))).toBe(false);
  });
  it('the database holds the same rule, and the link is never built from the stored text', () => {
    const sql = readFileSync('db/migrations/0084_share_card.sql', 'utf8');
    expect(sql.match(/\^\(help\|tool:\[a-z0-9-\]\{1,40\}\)\$/g)?.length).toBe(2);
    const card = readFileSync('src/lib/look/ShareCard.svelte', 'utf8');
    expect(card).toContain('cardLink(card)');
    expect(card).not.toMatch(/href=\{card/);
    expect(card).not.toContain('@html');
  });
});
